import React, { useState } from 'react';
import { Modal, ModalFooter, Table, Button, Link, Icon, Tooltip, Typography, Horizontal, Vertical } from '@/components';
import type { TableColumn } from '@/components';
import { StatusPill, StatusText, runStatusPillKind } from './primitives';
import { c, spacing } from '../styles';
import styles from './RunHistoryModal.module.css';
import { formatRowsFull, formatSizeMB } from '../utils';
import type { CacheRun, DataModel, RunType, TableRunResult } from '../types';

// Note cell: single line, truncated so it never widens the table. The full text
// shows on hover (tooltip). No copy affordance.
const NoteCell: React.FC<{ note?: string }> = ({ note }) => {
  if (!note) return <>—</>;
  return (
    <Tooltip content={note} maxWidth={320}>
      <span className={styles.noteText}>{note}</span>
    </Tooltip>
  );
};

// Each run history row carries an event-type icon so scheduled builds, ad-hoc
// refreshes, config/model changes, and purges are distinguishable at a glance.
const RUN_TYPE_ICON: Record<RunType, React.ComponentProps<typeof Icon>['name']> = {
  Scheduled: 'clock',
  'Ad-hoc': 'refresh',
  'Config change': 'pencil',
  'Model update': 'pencil',
  Purge: 'eye-undo',
};

const RunTypeCell: React.FC<{ runType: RunType; icon?: boolean }> = ({ runType, icon = true }) => (
  <Horizontal gap={spacing.B} align="center">
    {icon && <Icon name={RUN_TYPE_ICON[runType]} size="s" color={c['content-secondary']} />}
    <span>{runType}</span>
  </Horizontal>
);

// Run history lists cache builds only — Scheduled and Ad-hoc runs. Purge and
// model-update events are tracked elsewhere and excluded here.
const CACHE_RUN_TYPES: RunType[] = ['Scheduled', 'Ad-hoc'];

/** `radiant` (11 Nov, review 1h RH2–RH4, RD2–RD3): no outer table border, no event-type icons,
 *  status as icon + text (Object Table). Copy unchanged. Off = the pre-pass look (gear Original). */
export const RunHistoryModal: React.FC<{ model: DataModel; onClose: () => void; radiant?: boolean }> = ({ model, onClose, radiant = false }) => {
  const Status = radiant ? StatusText : StatusPill;
  const runs = (model.cache?.runs ?? []).filter((r) => CACHE_RUN_TYPES.includes(r.runType));
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const selectedRun = selectedRunId ? runs.find((r) => r.id === selectedRunId) ?? null : null;

  const tableName = (id: string) => model.tables.find((t) => t.id === id)?.name ?? id;

  const runColumns: TableColumn<CacheRun>[] = [
    { key: 'runType', label: 'Event type', render: (_v, row) => <RunTypeCell runType={row.runType} icon={!radiant} /> },
    { key: 'start', label: 'Start time', render: (_v, row) => row.startTime },
    { key: 'end', label: 'End time', render: (_v, row) => row.endTime ?? '—' },
    { key: 'rows', label: 'No. of rows', align: 'right', render: (_v, row) => (row.rows != null ? formatRowsFull(row.rows) : '—') },
    { key: 'status', label: 'Status', render: (_v, row) => <Status kind={runStatusPillKind(row.status)} label={row.status} /> },
    {
      key: 'logs',
      label: '',
      align: 'right',
      render: (_v, row) =>
        row.tableResults.length > 0 ? (
          <Link href="#" onClick={(e) => { e.preventDefault(); setSelectedRunId(row.id); }}>View details</Link>
        ) : (
          '—'
        ),
    },
  ];

  const resultColumns: TableColumn<TableRunResult>[] = [
    { key: 'table', label: 'Table', render: (_v, row) => tableName(row.tableId) },
    { key: 'status', label: 'Status', render: (_v, row) => <Status kind={runStatusPillKind(row.status)} label={row.status} /> },
    { key: 'rows', label: 'Rows', render: (_v, row) => formatRowsFull(row.rows) },
    { key: 'size', label: 'Size', render: (_v, row) => formatSizeMB(row.sizeMB) },
    { key: 'duration', label: 'Duration', render: (_v, row) => `${row.durationSec}s` },
    { key: 'window', label: 'Cached', render: (_v, row) => row.windowApplied },
    { key: 'note', label: 'Note', render: (_v, row) => <NoteCell note={row.note} /> },
  ];

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={selectedRun ? 'Run details' : 'Run history'}
      size="M3"
      footer={
        <ModalFooter
          /* Details view: Back (secondary) + Close (primary) in the footer, no link on top (Vivek + Abhinav, 13 Nov). */
          secondaryAction={radiant && selectedRun ? <Button variant="secondary" onClick={() => setSelectedRunId(null)}>Back</Button> : undefined}
          primaryAction={<Button variant="primary" onClick={onClose}>Close</Button>}
        />
      }
    >
      {selectedRun ? (
        <Vertical gap={spacing.D} className={radiant ? styles.frame : undefined}>
          {!radiant && (
            <Link href="#" onClick={(e) => { e.preventDefault(); setSelectedRunId(null); }}>
              ← Back to run history
            </Link>
          )}
          <Horizontal gap={spacing.C} align="center">
            {/* Title = the run's timestamp (Vivek, 11 Nov); Original keeps "{type} run · {time}". */}
            <Typography variant="content-label" color="base" noMargin>
              {radiant ? selectedRun.startTime : `${selectedRun.runType} run · ${selectedRun.startTime}`}
            </Typography>
            <Status kind={runStatusPillKind(selectedRun.status)} label={selectedRun.status} />
          </Horizontal>
          {/* Description removed in Radiant new (Vivek, 11 Nov). */}
          {!radiant && (
            <Typography variant="body-normal" color="gray-light" noMargin>
              Per-table results for this run — useful for debugging failures and seeing where cache space is going.
            </Typography>
          )}
          <div className={radiant ? styles.scroll : undefined}>
          <Table
            columns={resultColumns as unknown as TableColumn[]}
            data={selectedRun.tableResults as unknown as Record<string, unknown>[]}
            rowKey="tableId"
            bordered={!radiant}
            stickyHeader={radiant}
          />
          </div>
        </Vertical>
      ) : (
        <Vertical gap={spacing.C} className={radiant ? styles.frame : undefined}>
          {/* Description removed in Radiant new (Vivek, 11 Nov). */}
          {!radiant && (
            <Typography variant="body-normal" color="gray-light" noMargin>
              Every scheduled and manual cache run, newest first. Open a run for its per-table breakdown.
            </Typography>
          )}
          <div className={radiant ? styles.scroll : undefined}>
          <Table
            columns={runColumns as unknown as TableColumn[]}
            data={runs as unknown as Record<string, unknown>[]}
            rowKey="id"
            bordered={!radiant}
            hoverable
            stickyHeader={radiant}
          />
          </div>
        </Vertical>
      )}
    </Modal>
  );
};

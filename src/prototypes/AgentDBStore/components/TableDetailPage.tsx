import React, { useMemo, useState } from 'react';
import {
  ActionMenu,
  ActionMenuItem,
  Alert,
  Button,
  Card,
  Horizontal,
  Modal,
  ModalFooter,
  NoData,
  Select,
  Table,
  TableColumn,
  TextInput,
  Typography,
  Vertical,
} from '@/components';
import { spacing } from '@tokens/spacing';
import { Column, ColumnTypeId, PendingChange, StoreTable } from '../types';
import { COLUMN_TYPES, formatBytes, formatCompact, formatWhen, previewRows, RESERVED_WORDS, typeDef, typeLabel } from '../data';
import { newChangeId, useAgentDB } from '../store';
import { DemoAction, SectionHeader, StatusPill } from './primitives';
import { DropTableModal, LoadRunningModal, TruncateModal } from './TableModals';
import styles from './TableDetailPage.module.css';

const TYPE_OPTIONS = COLUMN_TYPES.map((t) => ({ id: t.id, label: t.label }));

interface TableDetailPageProps {
  table: StoreTable;
  onBack: () => void;
  toast: (message: string, type?: 'success' | 'info') => void;
}

export const TableDetailPage: React.FC<TableDetailPageProps> = ({ table, onBack, toast }) => {
  const store = useAgentDB();
  const [pending, setPending] = useState<PendingChange[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [confirm, setConfirm] = useState<'truncate' | 'drop' | 'blocked' | null>(null);
  const [menuKey, setMenuKey] = useState(0);

  // Inline editors
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [addName, setAddName] = useState('');
  const [addType, setAddType] = useState<ColumnTypeId>('text');
  const [addError, setAddError] = useState<string | null>(null);

  const closeMenus = () => setMenuKey((k) => k + 1);

  const stagedRename = useMemo(() => {
    const map = new Map<string, string>();
    for (const change of pending) if (change.kind === 'rename') map.set(change.columnId, change.to);
    return map;
  }, [pending]);

  const stagedWiden = useMemo(() => {
    const map = new Map<string, ColumnTypeId>();
    for (const change of pending) if (change.kind === 'widen') map.set(change.columnId, change.to);
    return map;
  }, [pending]);

  const stagedAdds = pending.filter((change) => change.kind === 'add');

  /** Every name in play: current names with staged renames applied, plus staged adds. */
  const namesInPlay = useMemo(() => {
    const names = table.columns.map((col) => (stagedRename.get(col.id) ?? col.name).toLowerCase());
    for (const add of stagedAdds) names.push(add.name.toLowerCase());
    return names;
  }, [table.columns, stagedRename, stagedAdds]);

  const validateNewName = (raw: string, ignoring?: string): string | null => {
    const name = raw.trim();
    if (!name) return 'Give the column a name.';
    if (RESERVED_WORDS.includes(name.toLowerCase())) return `${name} is a reserved word — pick another name.`;
    const others = namesInPlay.filter((n) => n !== (ignoring ?? '').toLowerCase());
    if (others.includes(name.toLowerCase())) return `A column named ${name} already exists.`;
    return null;
  };

  const stageRename = (col: Column) => {
    const current = stagedRename.get(col.id) ?? col.name;
    if (renameValue.trim() === current) {
      setRenamingId(null);
      return;
    }
    const error = validateNewName(renameValue, current);
    if (error) {
      setRenameError(error);
      return;
    }
    setPending((changes) => {
      const rest = changes.filter((ch) => !(ch.kind === 'rename' && ch.columnId === col.id));
      return [...rest, { kind: 'rename', id: newChangeId(), columnId: col.id, from: col.name, to: renameValue.trim() }];
    });
    setRenamingId(null);
    setRenameError(null);
  };

  const stageAdd = () => {
    const error = validateNewName(addName);
    if (error) {
      setAddError(error);
      return;
    }
    setPending((changes) => [...changes, { kind: 'add', id: newChangeId(), name: addName.trim(), type: addType }]);
    setAdding(false);
    setAddName('');
    setAddType('text');
    setAddError(null);
  };

  const discard = () => {
    setPending([]);
    setRenamingId(null);
    setAdding(false);
  };

  // Preview: first 100 rows (PRD Req 6). Columns added after a load stay empty until the next load.
  const emptyIds = store.emptyColumnIds(table.id);
  const preview = useMemo(
    () => (table.state === 'loaded' ? previewRows(table, emptyIds) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [table.state, table.columns, table.rowCount, table.id, emptyIds.size],
  );
  const previewColumns: TableColumn[] = table.columns.map((col) => ({
    key: col.id,
    label: col.name,
    minWidth: '120px',
  }));
  const previewData = preview.map((row, i) => {
    const record: Record<string, unknown> = { __id: `row_${i}` };
    table.columns.forEach((col, colIdx) => {
      record[col.id] = row[colIdx];
    });
    return record;
  });

  const subtitle = [
    table.schema,
    table.state === 'loaded' ? formatBytes(table.sizeBytes) : 'no data yet',
    table.state === 'loaded' ? `${formatCompact(table.rowCount)} rows` : null,
    table.lastUpdated ? `updated ${formatWhen(table.lastUpdated).toLowerCase()}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Vertical gap={spacing.F}>
      <Horizontal justify="space-between" align="center">
        <Vertical gap={spacing.A} align="start">
          <Button variant="tertiary" size="small" icon="chevron-left" onClick={onBack}>
            All tables
          </Button>
          <Horizontal gap={spacing.C} align="center">
            <Typography variant="page-title" color="base" noMargin>
              {table.name}
            </Typography>
            {table.loading ? (
              <StatusPill kind="info" label="Load in progress" />
            ) : (
              table.state === 'empty' && <StatusPill kind="neutral" label="Created, empty" />
            )}
          </Horizontal>
          <Typography variant="footnote" color="gray-light" noMargin>
            {subtitle}
          </Typography>
        </Vertical>
        <ActionMenu
          key={menuKey}
          placement="bottom-end"
          trigger={<Button variant="secondary" size="small" iconOnly icon="more" aria-label="Table actions">Actions</Button>}
        >
          <ActionMenuItem
            label="Empty table"
            onClick={() => {
              setConfirm(table.loading ? 'blocked' : 'truncate');
              closeMenus();
            }}
          />
          <ActionMenuItem
            label="Delete table"
            destructive
            onClick={() => {
              setConfirm(table.loading ? 'blocked' : 'drop');
              closeMenus();
            }}
          />
        </ActionMenu>
      </Horizontal>

      {!table.loading && (
        <div className={styles.demoStrip}>
          <DemoAction
            label={table.state === 'loaded' ? 'Simulate another load from your ETL tool' : 'Simulate a load from your ETL tool'}
            onClick={() => {
              store.beginLoad(table.id);
              toast(`A load is arriving in ${table.name}…`, 'info');
              window.setTimeout(() => {
                store.simulateLoad(table.id);
                toast(`${table.name} is loaded.`, 'success');
              }, 4000);
            }}
          />
        </div>
      )}

      <Card className={styles.sectionCard}>
        <Vertical gap={spacing.D} className={styles.sectionBody}>
          <SectionHeader title={`Columns (${table.columns.length + stagedAdds.length})`} />
          <Vertical className={styles.columnList}>
            {table.columns.map((col) => {
              const shownName = stagedRename.get(col.id) ?? col.name;
              const widenTarget = stagedWiden.get(col.id);
              const def = typeDef(col.type);
              return (
                <Horizontal key={col.id} gap={spacing.C} align="center" className={styles.columnRow}>
                  {renamingId === col.id ? (
                    <Horizontal gap={spacing.B} align="center" className={styles.renameEditor}>
                      <TextInput
                        showLabel={false}
                        value={renameValue}
                        onChange={(e) => {
                          setRenameValue(e.target.value);
                          setRenameError(null);
                        }}
                        error={!!renameError}
                        errorMessage={renameError ?? undefined}
                        aria-label="New column name"
                      />
                      <Button variant="secondary" size="small" onClick={() => stageRename(col)}>
                        Rename
                      </Button>
                      <Button variant="tertiary" size="small" onClick={() => setRenamingId(null)}>
                        Cancel
                      </Button>
                    </Horizontal>
                  ) : (
                    <Horizontal gap={spacing.B} align="center" className={styles.columnName}>
                      <Typography variant="body-normal" color="base" noMargin>
                        {shownName}
                      </Typography>
                      {stagedRename.has(col.id) && <StatusPill kind="info" label={`was ${col.name}`} />}
                    </Horizontal>
                  )}

                  <Horizontal gap={spacing.B} align="center" className={styles.columnType}>
                    <Typography variant="footnote" color="gray-light" noMargin>
                      {typeLabel(col.type)}
                    </Typography>
                    {col.isKey && <Typography variant="footnote" color="gray-light" noMargin>· identifies the row</Typography>}
                    {widenTarget && <StatusPill kind="info" label={`→ ${typeLabel(widenTarget)}`} />}
                    {col.updating && <StatusPill kind="warning" label="Updating" />}
                  </Horizontal>

                  <span className={styles.columnAction}>
                    <ActionMenu
                      key={`col-${col.id}-${menuKey}`}
                      placement="bottom-end"
                      trigger={
                        <Button variant="tertiary" size="small" iconOnly icon="more" aria-label={`Actions for ${shownName}`}>
                          Actions
                        </Button>
                      }
                    >
                      <ActionMenuItem
                        label="Rename column"
                        onClick={() => {
                          setRenamingId(col.id);
                          setRenameValue(shownName);
                          setRenameError(null);
                          closeMenus();
                        }}
                      />
                      {def.widensTo && !col.isKey && (
                        <ActionMenuItem
                          label={`Widen — ${def.widenLabel ?? typeLabel(def.widensTo)}`}
                          disabled={!!col.updating || stagedWiden.has(col.id)}
                          onClick={() => {
                            if (!col.updating && !stagedWiden.has(col.id) && def.widensTo) {
                              setPending((changes) => [
                                ...changes,
                                { kind: 'widen', id: newChangeId(), columnId: col.id, from: col.type, to: def.widensTo as ColumnTypeId },
                              ]);
                            }
                            closeMenus();
                          }}
                        />
                      )}
                    </ActionMenu>
                  </span>
                </Horizontal>
              );
            })}

            {stagedAdds.map((change) => (
              <Horizontal key={change.id} gap={spacing.C} align="center" className={styles.columnRow}>
                <Horizontal gap={spacing.B} align="center" className={styles.columnName}>
                  <Typography variant="body-normal" color="base" noMargin>
                    {change.name}
                  </Typography>
                  <StatusPill kind="info" label="New" />
                </Horizontal>
                <Horizontal gap={spacing.B} align="center" className={styles.columnType}>
                  <Typography variant="footnote" color="gray-light" noMargin>
                    {typeLabel(change.type)}
                  </Typography>
                </Horizontal>
                <span className={styles.columnAction}>
                  <Button
                    variant="tertiary"
                    size="small"
                    iconOnly
                    icon="trash-can"
                    aria-label={`Remove ${change.name}`}
                    onClick={() => setPending((changes) => changes.filter((ch) => ch.id !== change.id))}
                  >
                    Remove
                  </Button>
                </span>
              </Horizontal>
            ))}

            {adding ? (
              <Horizontal gap={spacing.C} align="start" className={styles.addRow}>
                <div className={styles.columnName}>
                  <TextInput
                    showLabel={false}
                    placeholder="column_name"
                    value={addName}
                    onChange={(e) => {
                      setAddName(e.target.value);
                      setAddError(null);
                    }}
                    error={!!addError}
                    errorMessage={addError ?? undefined}
                    aria-label="New column name"
                  />
                </div>
                <div className={styles.columnType}>
                  <Select options={TYPE_OPTIONS} value={addType} onChange={(v) => setAddType(v as ColumnTypeId)} aria-label="New column type" fullWidth />
                </div>
                <Horizontal gap={spacing.B} align="center" className={styles.addActions}>
                  <Button variant="secondary" size="small" onClick={stageAdd}>
                    Add
                  </Button>
                  <Button variant="tertiary" size="small" onClick={() => setAdding(false)}>
                    Cancel
                  </Button>
                </Horizontal>
              </Horizontal>
            ) : (
              <div className={styles.addButtonRow}>
                <Button variant="tertiary" size="small" icon="plus" onClick={() => setAdding(true)}>
                  Add column
                </Button>
              </div>
            )}
          </Vertical>
        </Vertical>
      </Card>

      <Card className={styles.sectionCard}>
        <Vertical gap={spacing.D} className={styles.sectionBody}>
          <SectionHeader
            title="Preview"
            actions={
              table.state === 'loaded' ? (
                <Typography variant="footnote" color="gray-light" noMargin>
                  First 100 rows
                </Typography>
              ) : undefined
            }
          />
          {table.state === 'loaded' ? (
            <div className={styles.previewScroll}>
              <Table columns={previewColumns} data={previewData} rowKey="__id" compact stickyHeader hoverable={false} />
            </div>
          ) : (
            <div className={styles.previewEmpty}>
              <NoData
                title="No data loaded yet"
                description="Once your ETL tool loads this table, the first 100 rows show here."
              />
            </div>
          )}
        </Vertical>
      </Card>

      {pending.length > 0 && (
        <div className={styles.pendingBar}>
          <Typography variant="content-label" color="base" noMargin>
            {pending.length} {pending.length === 1 ? 'change' : 'changes'} pending
          </Typography>
          <Horizontal gap={spacing.B} align="center">
            <Button variant="tertiary" size="small" onClick={discard}>
              Discard
            </Button>
            <Button variant="primary" size="small" onClick={() => setReviewing(true)}>
              Save
            </Button>
          </Horizontal>
        </div>
      )}

      {reviewing && (
        <ReviewChangesModal
          table={table}
          changes={pending}
          onCancel={() => setReviewing(false)}
          onConfirm={() => {
            const hasWiden = pending.some((ch) => ch.kind === 'widen');
            store.applyChanges(table.id, pending);
            setPending([]);
            setReviewing(false);
            toast(hasWiden ? 'Changes saved. Widening can take a while on a big table — loads keep working.' : 'Changes saved.', 'success');
          }}
        />
      )}

      {confirm === 'blocked' && <LoadRunningModal table={table} onClose={() => setConfirm(null)} />}

      {confirm === 'truncate' && (
        <TruncateModal
          table={table}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            store.truncateTable(table.id);
            setConfirm(null);
            toast(`${table.name} is now empty. The table and its columns stay.`, 'info');
          }}
        />
      )}

      {confirm === 'drop' && (
        <DropTableModal
          table={table}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const name = table.name;
            setConfirm(null);
            store.dropTable(table.id);
            toast(`${name} is deleted.`, 'info');
            onBack();
          }}
        />
      )}
    </Vertical>
  );
};

/** Save-with-review: plain-English summary, then warnings only when they apply (PRD Req 3 step 3). */
const ReviewChangesModal: React.FC<{
  table: StoreTable;
  changes: PendingChange[];
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ table, changes, onCancel, onConfirm }) => {
  const lines = changes.map((change) => {
    if (change.kind === 'add') return `Adding ${change.name} (${typeLabel(change.type).toLowerCase()}).`;
    if (change.kind === 'rename') return `Renaming ${change.from} to ${change.to}.`;
    const def = typeDef(change.from);
    return def.widensTo === 'high-precision-decimal'
      ? `Widening ${columnName(table, change.columnId)} to allow more decimal places.`
      : `Widening ${columnName(table, change.columnId)} to ${typeLabel(change.to).toLowerCase()}.`;
  });

  const renames = changes.filter((ch) => ch.kind === 'rename');
  const adds = changes.filter((ch) => ch.kind === 'add');

  const warnings: string[] = [];
  if (renames.length > 0) {
    const olds = renames.map((r) => (r.kind === 'rename' ? r.from : '')).join(', ');
    const news = renames.map((r) => (r.kind === 'rename' ? r.to : '')).join(', ');
    warnings.push(`Anything that reads ${olds} (dashboards, models, agents) will break until it's updated.`);
    warnings.push(`Your ETL tool must send ${news} from the next load, or that column will fail to load.`);
  }
  if (adds.length > 0) {
    const names = adds.map((a) => (a.kind === 'add' ? a.name : '')).join(', ');
    warnings.push(`Your ETL tool must start sending ${names}, or it stays empty.`);
  }

  return (
    <Modal
      isOpen
      onClose={onCancel}
      title="Review changes"
      size="medium"
      footer={
        <ModalFooter
          secondaryAction={
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          }
          primaryAction={
            <Button variant="primary" onClick={onConfirm}>
              Confirm
            </Button>
          }
        />
      }
    >
      <Vertical gap={spacing.D}>
        <Vertical gap={spacing.A}>
          {lines.map((line, i) => (
            <Typography key={i} variant="body-normal" color="base" noMargin>
              {line}
            </Typography>
          ))}
        </Vertical>
        {warnings.map((warning, i) => (
          <Alert key={i} status="warning" variant="section" dismissible={false} message={warning} />
        ))}
      </Vertical>
    </Modal>
  );
};

function columnName(table: StoreTable, columnId: string): string {
  return table.columns.find((col) => col.id === columnId)?.name ?? 'the column';
}

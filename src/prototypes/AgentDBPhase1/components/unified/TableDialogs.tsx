// Exploration 7, "Unified": the two dialogs only data ThoughtSpot holds has.
// - Load CSV into a table that came from a CSV: add rows (append) or replace them all (override).
//   Designer's ruling, 18 Dec: a CSV table has no Empty; new data comes in through this.
// - Empty a pipeline table: the rows go, the table and every model on it stay.
// The words are placeholders for the designer's copy.
import React, { useState } from 'react';
import { Alert, Button, ConfirmDialog, FileUploader, Radio, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import { hasV2 } from '../../explorations';
import type { Load } from '../../types';
import { fmtRows, fmtSize, ME, NOW, parseRows, stamp } from '../../lib/format';
import { Dialog, Fact } from '../bits';
import css from './unified.module.css';

/**
 * Round 4 sample: next month's file. Its last column is renamed (weekend_gross_target becomes
 * gross_target) and it has one new column, notes. A rename can't be told from a new column, so the
 * dialog says plainly what happens: columns new in the file are added; columns missing from the file
 * stay in the table and are left empty for the new rows.
 */
const renamed = (name: string) => {
  const parts = name.split('_');
  return parts.length > 2 ? parts.slice(-2).join('_') : `${name}_amount`;
};
const sampleFor = (_table: string, cols: string[]) => ({
  name: 'targets_next_month.csv',
  rows: 1240,
  bytes: 1240 * 96,
  cols: cols.slice(0, -1).concat(cols.length ? [renamed(cols[cols.length - 1])] : [], cols.includes('notes') ? [] : ['notes']),
});

export const LoadCsvIntoTable: React.FC<{ store: Store; tableId: string }> = ({ store, tableId }) => {
  const t = store.table(tableId);
  const [mode, setMode] = useState<'append' | 'replace'>('append');
  const [file, setFile] = useState<ReturnType<typeof sampleFor> | null>(null);
  const close = () => store.setDialog(null);
  if (!t) return null;
  const added = file ? file.cols.filter((c) => !t.cols.some((x) => x.name === c)) : [];
  const missing = file ? t.cols.map((c) => c.name).filter((c) => !file.cols.includes(c)) : [];
  const run = () => {
    if (!file) return;
    const before = parseRows(t.rows);
    const after = mode === 'append' ? before + file.rows : file.rows;
    const at = stamp(NOW);
    store.setTables((prev) =>
      prev.map((x) =>
        x.id !== tableId
          ? x
          : {
              ...x,
              rows: fmtRows(after),
              size: fmtSize(mode === 'append' ? x.gb * 1e9 + file.bytes : file.bytes),
              gb: (mode === 'append' ? x.gb * 1e9 + file.bytes : file.bytes) / 1e9,
              modified: at,
              loaded: at,
              // A new column in the file is added to the table (designer's ruling: schema change allowed).
              cols: x.cols.concat(added.map((name) => ({ name, type: 'VARCHAR(255)', notNull: false, semantic: '' as const }))),
            },
      ),
    );
    store.setLoads((prev) => [{ id: prev.length + 1, age: 0, status: 'Completed', user: ME, table: tableId, ms: 1900, bytes: file.bytes, rows: file.rows, why: '', mode: mode === 'append' ? 'added' : 'replaced' } as Load, ...prev]);
    close();
    store.setFlash({ id: tableId, kind: 'changed' });
    store.say(mode === 'append' ? `Added ${fmtRows(file.rows)} rows to ${tableId}. It has ${fmtRows(after)} rows now.` : `Replaced the rows of ${tableId}. It has ${fmtRows(after)} rows now.`, {
      type: 'success',
      action: { label: 'View loads', run: () => store.go({ kind: 'agentdb', tab: 'loads', loadsTable: tableId }) },
    });
  };
  return (
    <Dialog
      title={`Load CSV into ${tableId}`}
      onClose={close}
      secondary={
        <Button variant="secondary" onClick={close}>
          Cancel
        </Button>
      }
      primary={
        <Button variant="primary" disabled={!file} onClick={run}>
          {mode === 'append' ? 'Add rows' : 'Replace rows'}
        </Button>
      }
    >
      <Typography variant="body-normal" color="gray" noMargin>
        {tableId} came from a CSV upload. Load a new file into it. Models built on {tableId} keep working.
      </Typography>
      {/* Exploration 10 (blind test, round 3): pick your own file, as in Upload CSV; the sample stays for the prototype. */}
      {hasV2(store.exploration) && (
        <FileUploader
          label="CSV file"
          accept=".csv,text/csv"
          buttonLabel="Choose a file"
          showFileList={false}
          onFilesChange={(items) => {
            const f = items[0]?.file;
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => {
              const lines = String(reader.result).split(/\r?\n/).filter((l) => l.trim());
              if (lines.length < 2) {
                store.say('That file has no rows.');
                return;
              }
              setFile({ name: f.name, rows: lines.length - 1, bytes: f.size, cols: lines[0].split(',').map((c) => c.trim().replace(/^"|"$/g, '').toLowerCase().replace(/\W+/g, '_')) });
            };
            reader.readAsText(f);
          }}
        />
      )}
      <div className={css.fileRow}>
        {file ? (
          <Fact label="File">{`${file.name}, ${fmtRows(file.rows)} rows`}</Fact>
        ) : (
          <Typography variant="body-normal" color="gray-light" as="span" noMargin>
            No file chosen
          </Typography>
        )}
        <Button variant="secondary" size="small" onClick={() => setFile(sampleFor(tableId, t.cols.map((c) => c.name)))}>
          {file ? 'Use another sample file' : 'Use a sample file'}
        </Button>
      </div>
      <Vertical gap={spacing.B}>
        <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
          What happens to the rows already there
        </Typography>
        <div className={css.choices}>
          <Radio name="csv-mode" value="append" label={`Add rows: keep the ${t.rows} rows and add the file's rows`} checked={mode === 'append'} onChange={() => setMode('append')} />
          <Radio name="csv-mode" value="replace" label="Replace all rows with the file's rows" checked={mode === 'replace'} onChange={() => setMode('replace')} />
        </div>
      </Vertical>
      {/* Round 4: what a changed file does to the table, said before Run. Placeholder words. */}
      {(added.length > 0 || missing.length > 0) && (
        <Alert
          dismissible={false}
          status="warning"
          variant="section-multiline"
          message={[
            added.length ? `New in the file: ${added.join(', ')}. ${added.length === 1 ? 'It is' : 'They are'} added to ${tableId}.` : '',
            missing.length ? `Not in the file: ${missing.join(', ')}. ${missing.length === 1 ? 'It stays' : 'They stay'} in ${tableId}, empty for these rows. If a column was renamed, rename it in the file to match.` : '',
          ]
            .filter(Boolean)
            .join(' ')}
        />
      )}
    </Dialog>
  );
};

export const EmptyTable: React.FC<{ store: Store; tableId: string }> = ({ store, tableId }) => {
  const t = store.table(tableId);
  const close = () => store.setDialog(null);
  if (!t) return null;
  return (
    <ConfirmDialog
      isOpen
      status="danger"
      title={`Empty ${tableId}?`}
      message={`All ${t.rows} rows of ${tableId} are deleted. The table, its columns and every model built on it stay. It can be loaded again.`}
      confirmText="Empty table"
      cancelText="Cancel"
      onCancel={close}
      onConfirm={() => {
        const at = stamp(NOW);
        store.setTables((prev) => prev.map((x) => (x.id === tableId ? { ...x, rows: '0', gb: 0, size: '0 B', modified: at } : x)));
        close();
        store.setFlash({ id: tableId, kind: 'changed' });
        store.say(`${tableId} is empty. Its columns and models stay.`, { type: 'success' });
      }}
    />
  );
};

/**
 * PRD 4.1 (designer's ruling, 22 Dec): deleting a CSV table is a plain confirm, never the SQL editor.
 * While models use the table it cannot be deleted, as with the product's dependency management.
 */
export const DeleteTable: React.FC<{ store: Store; tableId: string }> = ({ store, tableId }) => {
  const t = store.table(tableId);
  const close = () => store.setDialog(null);
  if (!t) return null;
  const d = t.deps;
  if (d.length) {
    return (
      <ConfirmDialog
        isOpen
        status="warning"
        title={`${tableId} can't be deleted`}
        message={`It is used by ${d.length} ${d.length === 1 ? 'model' : 'models'}: ${d.length <= 3 ? d.join(', ') : `${d.slice(0, 2).join(', ')} and ${d.length - 2} more`}. Remove it from ${d.length === 1 ? 'that model' : 'those models'} first.`}
        confirmText="Close"
        hideCancelButton
        onCancel={close}
        onConfirm={close}
      />
    );
  }
  return (
    <ConfirmDialog
      isOpen
      status="danger"
      title={`Delete ${tableId}?`}
      message={`${tableId} and its ${t.rows} rows are deleted. This can't be undone.`}
      confirmText="Delete table"
      cancelText="Cancel"
      onCancel={close}
      onConfirm={() => {
        store.setTables((prev) => prev.filter((x) => x.id !== tableId));
        close();
        store.go({ kind: 'agentdb', tab: 'tables' });
        store.say(`${tableId} is deleted.`, { type: 'success' });
      }}
    />
  );
};

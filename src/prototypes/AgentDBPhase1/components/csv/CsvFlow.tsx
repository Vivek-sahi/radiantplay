import React, { useEffect, useRef, useState } from 'react';
import { Alert, Card, DotLoader, Icon, Illustration, Link, LoadingIndicator, Radio, Select, Table, TextInput, Typography } from '@/components';
import type { TableColumn } from '@/components';
import type { Store } from '../../store';
import type { Load } from '../../types';
import { newTable } from '../../data/tables';
import { fmtRows, fmtSize, ME, NOW, parseRows, stamp } from '../../lib/format';
import { FlowFooter, FlowHeader, type FlowAction } from '../flow/FlowFrame';
import flow from '../flow/flow.module.css';
import { clean, CSV_TYPES, parseCsv, sampleFile, type CsvCol, type CsvFile, type Separator } from './parse';
import css from './csv.module.css';

type Step = 0 | 1 | 2 | 3;
type YesNo = 'yes' | 'no';

const MAX_BYTES = 50e6;
const TITLES: Record<Step, string> = {
  0: 'Add a .CSV file',
  1: 'Add a .CSV file',
  2: 'Review and upload data',
  3: 'Upload CSV file',
};

const SEPARATORS: [Separator, string][] = [
  ['comma', 'Comma (,)'],
  ['semi', 'Semicolon (;)'],
  ['pipe', 'Pipe (|)'],
  ['space', 'Space'],
  ['tab', 'Tab'],
];
const YES_NO: [YesNo, string][] = [
  ['yes', 'Yes'],
  ['no', 'No'],
];
type Mode = 'append' | 'override';
/** Designer's feedback, 23 Dec: loading a CSV into an existing table is the same flow, plus this one question. */
const MODES: [Mode, string][] = [
  ['append', 'Append: add the file’s rows to the rows already there'],
  ['override', 'Override: replace all rows with the file’s rows'],
];
const NO_YES: [YesNo, string][] = [
  ['no', 'No'],
  ['yes', 'Yes'],
];

/** The Data type menu: the product's seven types under its "Select type" heading. */
const TYPE_OPTIONS = [{ id: 'select-type', label: 'Select type', disabled: true }, ...CSV_TYPES.map((t) => ({ id: t.type, label: t.label }))];

function Question<T extends string>({ legend, name, options, value, onChange }: {
  legend: string;
  name: string;
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className={css.question}>
      <legend>
        <Typography variant="body-normal" color="base" as="span" noMargin>
          {legend}
        </Typography>
      </legend>
      <div className={css.options}>
        {options.map(([v, label]) => (
          <Radio key={v} name={name} value={v} label={label} checked={value === v} onChange={() => onChange(v)} />
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Upload CSV, matched to the flow in ThoughtSpot today (screenshots of 16 Dec 2026 in
 * ~/agentdb-data-store/research/upload-csv-current-product): it covers the whole window; add a
 * file, review and upload, then join it or search it. The file loads into AgentDB.
 * The same in Phase 1 and in the explorations, because the product team reuses this flow as it is.
 */
export const CsvFlow: React.FC<{ store: Store; into?: string; sample?: boolean }> = ({ store, into, sample }) => {
  /** Loading into an existing CSV table, not making a new one. */
  const target = into ? store.table(into) : undefined;
  const [mode, setMode] = useState<Mode>('append');
  const [step, setStep] = useState<Step>(0);
  // The gear menu's screens open the flow with the sample file picked, so they need no file at hand.
  const [file, setFile] = useState<CsvFile | null>(() => (sample ? sampleFile() : null));
  const [name, setName] = useState(() => (sample ? sampleFile().name : ''));
  const [header, setHeader] = useState<YesNo>('yes');
  const [separator, setSeparator] = useState<Separator>('comma');
  const [colocated, setColocated] = useState<YesNo>('no');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [done, setDone] = useState<{ name: string; rows: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Nothing here outlives the flow: leaving it drops a read or an upload that is under way.
  const alive = useRef(true);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    alive.current = true;
    // The flow first checks which connections take uploads.
    timer.current = window.setTimeout(() => setStep((s) => (s === 0 ? 1 : s)), 700);
    return () => {
      alive.current = false;
      window.clearTimeout(timer.current);
    };
  }, []);

  const cancel = () => (target ? store.go({ kind: 'table', id: target.id, tab: 'agentdb' }) : store.go({ kind: 'agentdb', tab: 'tables' }));


  const readCsv = (picked: File) => {
    const part = picked.size > 5e6;
    const reader = new FileReader();
    reader.onload = () => {
      if (!alive.current) return;
      const text = String(reader.result);
      if (!text.trim()) {
        store.say('That file has no rows.');
        return;
      }
      setFile({ name: picked.name, size: picked.size, text, part, fixed: false, cols: [], rows: 0 });
      setName(picked.name);
      setError('');
    };
    reader.onerror = () => store.say('Could not read that file.');
    reader.readAsText(part ? picked.slice(0, 1e6) : picked);
  };
  const takeCsv = (picked: File) => {
    if (picked.size > MAX_BYTES) {
      store.say('That file is over 50 MB. Use Load data for larger files.');
      return;
    }
    readCsv(picked);
  };


  const next = () => {
    if (busy || !file) return;
    if (step === 1) {
      const parsed = parseCsv(file, header === 'yes', separator);
      if (!parsed) {
        store.say('That file has no rows.');
        return;
      }
      // The product dims the screen while it reads the file, then shows the review step.
      setBusy(true);
      timer.current = window.setTimeout(() => {
        setFile(parsed);
        setError('');
        setBusy(false);
        setStep(2);
      }, 500);
      return;
    }
    if (step !== 2) return;
    if (target) {
      setBusy(true);
      const f = file;
      timer.current = window.setTimeout(() => {
        const at = stamp(NOW);
        const after = mode === 'append' ? parseRows(target.rows) + f.rows : f.rows;
        const bytes = mode === 'append' ? target.gb * 1e9 + f.size : f.size;
        // A new column in the file is added to the table: a CSV table's structure comes from its file.
        const added = f.cols.filter((c) => !target.cols.some((x) => x.name === c.name));
        store.setTables((prev) =>
          prev.map((x) =>
            x.id !== target.id
              ? x
              : { ...x, rows: fmtRows(after), gb: bytes / 1e9, size: fmtSize(bytes), modified: at, loaded: at, cols: x.cols.concat(added.map((c) => ({ name: c.name, type: c.type, notNull: false, semantic: '' as const }))) },
          ),
        );
        store.setLoads((prev) => [{ id: prev.length + 1, age: 0, status: 'Completed', user: ME, table: target.id, ms: 2100, bytes: f.size, rows: f.rows, why: '', mode: mode === 'append' ? 'added' : 'replaced' } as Load, ...prev]);
        setBusy(false);
        setDone({ name: target.id, rows: f.rows });
        setStep(3);
      }, 900);
      return;
    }
    const id = clean(name);
    if (!id) {
      setError('Use letters or numbers in the file name. It becomes the table name.');
      return;
    }
    if (store.table(id)) {
      setError(`A table named ${id} exists. Change the file name.`);
      return;
    }
    setError('');
    setBusy(true);
    const f = file;
    timer.current = window.setTimeout(() => {
      const key = f.cols[0].name;
      const at = stamp(NOW);
      store.setTables((prev) =>
        prev.concat(
          newTable({
            id,
            source: 'CSV',
            made: 'csv',
            rows: fmtRows(f.rows),
            gb: f.size / 1e9,
            size: fmtSize(f.size),
            created: at,
            modified: at,
            loaded: at,
            cols: f.cols.map((c) => ({ name: c.name, type: c.type, notNull: false, semantic: '' })),
            tail: `DUPLICATE KEY (${key})\nDISTRIBUTED BY HASH (${key}) BUCKETS AUTO`,
          }),
        ),
      );
      store.setLoads((prev) => {
        const load = { id: prev.length + 1, age: 0, status: 'Completed', user: ME, table: id, ms: 2100, bytes: f.size, rows: f.rows, why: '', mode: 'created' } as Load;
        return [load, ...prev];
      });
      setBusy(false);
      setDone({ name: id, rows: f.rows });
      setStep(3);
    }, 900);
  };

  const setType = (i: number, type: string) =>
    setFile((f) => (f ? { ...f, cols: f.cols.map((c, j) => (j === i ? { ...c, type } : c)) } : f));

  const browse = (e: React.MouseEvent) => {
    e.preventDefault();
    input.current?.click();
  };

  const reviewColumns: TableColumn<CsvCol & { i: number }>[] = [
    { key: 'name', label: 'Column name', width: '45%' },
    {
      key: 'type',
      label: 'Data type',
      width: '27.5%',
      render: (_v, c) => (
        <Select size="small" fullWidth aria-label={`Data type of ${c.name}`} options={TYPE_OPTIONS} value={c.type} onChange={(v) => setType(c.i, v)} />
      ),
    },
    {
      key: 'sample',
      label: 'Sample data',
      render: (_v, c) => (
        <span className={css.sample}>
          {c.sample}
          <span className={css.lock} aria-hidden>
            <Icon name="lock" size="xs" />
          </span>
        </span>
      ),
    },
  ];

  let body: React.ReactNode;
  if (step === 0) {
    body = (
      <div className={css.loading}>
        <LoadingIndicator text="Checking available connections for data upload" />
      </div>
    );
  } else if (step === 1) {
    body = (
      <div
        className={css.step1}
        // A file dropped anywhere in the window is taken, as in the product.
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer?.files?.[0];
          if (f) takeCsv(f);
        }}
      >
        <div className={css.left}>
          <Card>
            <Card.Body>
              {/* The drop zone. Radiant's FileUploader is a field and a button, so this is laid out here, from tokens. */}
              <div className={[css.zone, over && css.zoneOver].filter(Boolean).join(' ')}>
                <span className={[css.glyph, file && css.glyphCsv].filter(Boolean).join(' ')} aria-hidden>
                  {file ? 'CSV' : <Icon name="plus" size="l" />}
                </span>
                <div className={css.zoneText}>
                  <Typography variant="content-label" color="base" noMargin>
                    {file ? file.name : 'Drag a file into this window or'}
                  </Typography>
                  <Link href="#" size="large" className={css.zoneLink} onClick={browse}>
                    {file ? 'Click here to upload a different file' : 'Click here to upload a file'}
                  </Link>
                </div>
                <Typography variant="body-normal" color="gray" noMargin>
                  Maximum file size for uploads: 50 MB
                </Typography>
                <input
                  ref={input}
                  type="file"
                  hidden
                  accept=".csv,.txt,text/csv,text/plain"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) takeCsv(f);
                    e.target.value = '';
                  }}
                />
              </div>
            </Card.Body>
          </Card>
          <div className={css.questions}>
            {target && <Question legend={`How should the rows go into ${target.id}?`} name="csv_mode" options={MODES} value={mode} onChange={setMode} />}
            <Question legend="Are column names defined in file header?" name="csv_hdr" options={YES_NO} value={header} onChange={setHeader} />
            <Question legend="How are fields separated?" name="csv_sep" options={SEPARATORS} value={separator} onChange={setSeparator} />
            <Question
              legend="Do you want this table to be colocated with other tables/models?"
              name="csv_colo"
              options={NO_YES}
              value={colocated}
              onChange={setColocated}
            />
          </div>
        </div>
        <aside className={css.right}>
          <Typography variant="section-label" as="h2" noMargin>
            Preparing your CSV file
          </Typography>
          <Typography variant="body-normal" color="base" noMargin>
            Ensure your data is in a CSV file before loading. A CSV file uses a delimiter, typically a comma, to separate fields. Follow these
            guidelines when creating your CSV file:
          </Typography>
          <ul>
            <li>Prefer using a comma as a delimiter to separate fields</li>
            <li>Enclose fields in double quotes if they contain the delimiter.</li>
          </ul>
          <div>
            <Link
              href="#"
              onClick={(e) => {
                e.preventDefault();
                store.say('Not part of this prototype');
              }}
            >
              Learn more
            </Link>
          </div>
        </aside>
      </div>
    );
  } else if (step === 2 && file) {
    body = (
      <div className={css.step2}>
        {!target && (
        <div className={css.name}>
          <TextInput
            label="CSV file name"
            value={name}
            autoComplete="off"
            spellCheck={false}
            error={!!error}
            errorMessage={error || undefined}
            // Exploration 3 (blind test, round 2, task 1): the field and its label are the live
            // product's and stay. A line under it says what the table will be called, as it is typed.
            disabled={busy}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') next();
            }}
          />
        </div>
        )}
        {target && (() => {
          // Designer's ruling (PRD 4.1): whatever the file brings, the differences from the table are flagged here.
          const added = file.cols.filter((c) => !target.cols.some((x) => x.name === c.name)).map((c) => c.name);
          const missing = target.cols.filter((x) => !file.cols.some((c) => c.name === x.name)).map((x) => x.name);
          if (!added.length && !missing.length) return null;
          const parts = [
            added.length ? `New in the file: ${added.join(', ')}. ${added.length === 1 ? 'It is' : 'They are'} added to ${target.id}.` : '',
            missing.length ? `Not in the file: ${missing.join(', ')}. ${mode === 'append' ? 'The new rows have no value there.' : 'The table keeps the column, with no values.'}` : '',
          ].filter(Boolean);
          return <Alert dismissible={false} status="warning" variant="page" message={parts.join(' ')} />;
        })()}
        <div className={css.cols}>
          <Table
            compact
            className={css.colsTable}
            rowKey="name"
            data={file.cols.map((c, i) => ({ ...c, i })) as unknown as Record<string, unknown>[]}
            columns={reviewColumns as unknown as TableColumn<Record<string, unknown>>[]}
          />
        </div>
      </div>
    );
  } else {
    body = (
      <div className={css.step3}>
        <Illustration id="success" size="xl" />
        <div className={css.done}>
          <Typography variant="headline-large" as="h2" noMargin>
            Success!
          </Typography>
          <Typography variant="body-large" color="base" noMargin>
            You have imported {(done?.rows ?? 0).toLocaleString('en-US')} rows.
          </Typography>
        </div>
      </div>
    );
  }

  // The buttons of each step. They sit in the footer, as in the product.
  let primary: FlowAction | undefined;
  let secondary: FlowAction | undefined;
  let extra: FlowAction | undefined;
  if (step === 1) {
    primary = { label: 'Next', disabled: !file || busy, onClick: next };
  } else if (step === 2) {
    secondary = {
      label: 'Back',
      disabled: busy,
      onClick: () => {
        setStep(1);
        setError('');
      },
    };
    primary = { label: 'Next', disabled: busy, onClick: next };
  } else if (step === 3 && done && target) {
    primary = { label: 'Done', onClick: () => store.go({ kind: 'table', id: target.id, tab: 'agentdb' }) };
  } else if (step === 3 && done) {
    secondary = { label: 'Join with existing data', onClick: () => store.go({ kind: 'table', id: done.name, tab: 'joins' }) };
    primary = {
      label: 'Start search on your data',
      onClick: () => {
        store.say(`Search opens on ${done.name}. Not part of this prototype.`);
        cancel();
      },
    };
  }

  return (
    <div className={flow.full} role="dialog" aria-modal="true" aria-label={TITLES[step]}>
      <FlowHeader title={TITLES[step]} />
      <div className={css.stage}>
        <div className={flow.body}>{body}</div>
        {busy && (
          // Reading or uploading: the screen dims under the product's three dots.
          <div className={css.dim}>
            <DotLoader message="Uploading your CSV file. This can take a few minutes." />
          </div>
        )}
      </div>
      <FlowFooter totalSteps={3} currentStep={Math.max(step, 1)} onCancel={cancel} cancelDisabled={busy} hideCancel={!!target && step === 3} extra={extra} secondary={secondary} primary={primary} />
    </div>
  );
};

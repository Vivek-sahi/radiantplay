import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, FormControl, Icon, Link, Modal, ModalFooter, TextInput, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store, TableTab } from '../../store';
import { Sql } from '../bits';
import { ddlOptionOf, hasFixes, hasOneGrid, hasReview, hasRound2, hasSystem, hasV2 } from '../../explorations';
import type { AgentTable } from '../../types';
import { madeOf } from '../../data/tables';
import { isCreate, normSrc, runDdl, SOURCES, TEMPLATES, used } from './ddl';
import { findBlanks, readStatement, starter, starterFor, type Range, type StatementKind } from './starters';
import shared from '../shared.module.css';
import styles from './ddl.module.css';

const RULES = 'CREATE TABLE, ALTER TABLE and DROP TABLE only, one statement at a time. Keys, indexes and partitioning go in the statement.';

/** The statement with its colours. Blanks still to fill are marked. */
const Coloured: React.FC<{ text: string; marks: Range[] }> = ({ text, marks }) => {
  const out: React.ReactNode[] = [];
  let at = 0;
  marks.forEach((m, i) => {
    out.push(<Sql key={`t${i}`}>{text.slice(at, m.start)}</Sql>);
    // A blank of several lines is marked line by line, without the indent.
    text
      .slice(m.start, m.end)
      .split(/(\n\s*)/)
      .forEach((part, j) =>
        out.push(
          j % 2 ? (
            part
          ) : (
            <span key={`b${i}.${j}`} className={styles.blank}>
              <Sql>{part}</Sql>
            </span>
          ),
        ),
      );
    at = m.end;
  });
  out.push(<Sql key="rest">{text.slice(at)}</Sql>);
  return <>{out}</>;
};

/** Exploration 2: the stand-in names of the templates. A statement that still has one is not ready to run. */
const PLACEHOLDERS = ['table_name', 'column_name', 'idx_name'];

/** Exploration 2: how many models show before "Show all". */
const MODELS_SHOWN = 3;

/** "Adds column discount to orders. No model is affected." becomes "Added column discount to orders." */
const PAST: Record<string, string> = { Adds: 'Added', Drops: 'Dropped', Changes: 'Changed', Renames: 'Renamed', Disconnects: 'Disconnected', Creates: 'Created' };
const pastOf = (pre: string, fallback: string): string => {
  const first = pre.split('. ')[0].replace(/\.$/, '');
  const verb = first.split(' ')[0];
  return PAST[verb] ? `${PAST[verb]}${first.slice(verb.length)}.` : fallback;
};

/**
 * Exploration 2: a change that is refused because models use the table (blind test, round 1,
 * task 5: the refusal named two models, "and 10 more", and stopped there). Every model is listed
 * and opens, and the next step is said in plain words. Radiant Alert, Link, Button and Typography.
 */
const Blocked: React.FC<{ store: Store; table: AgentTable; drop: boolean }> = ({ store, table, drop }) => {
  const [all, setAll] = useState(false);
  const n = table.deps.length;
  const models = all ? table.deps : table.deps.slice(0, MODELS_SHOWN);
  const openModel = (m: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    store.say(`${m} opens in Data workspace. Not part of this prototype.`);
  };
  // Exploration 3 (blind test, round 2, task 5). Every model shows at once, so the dialog does not
  // grow when "Show all 12" is clicked, and each has its author, because the advice is to ask them.
  // The author is the table's, as on the Dependents tab and in the PM prototype.
  if (hasRound2(store.exploration)) {
    return (
      <div className={styles.blocked}>
        <Alert
          dismissible={false}
          status="warning"
          variant="section-multiline"
          message={
            drop
              ? `${table.id} cannot be dropped yet. ${n} ${n === 1 ? 'model' : 'models'} in ThoughtSpot ${n === 1 ? 'uses' : 'use'} it.`
              : `This change is not allowed yet. ${n} ${n === 1 ? 'model' : 'models'} in ThoughtSpot ${n === 1 ? 'uses' : 'use'} ${table.id}.`
          }
        />
        <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
          {n === 1 ? 'Model' : 'Models'} that {n === 1 ? 'uses' : 'use'} {table.id}, and {n === 1 ? 'its author' : 'their authors'}
        </Typography>
        <ul className={`${styles.models} ${styles.modelsAll}`} tabIndex={n > 12 ? 0 : undefined} aria-label={`Models that use ${table.id}`}>
          {table.deps.map((m) => (
            <li key={m} className={styles.model}>
              <Link href="#" onClick={openModel(m)}>
                {m}
              </Link>
              <Typography variant="footnote" color="gray-light" as="span" noMargin>
                {table.author}
              </Typography>
            </li>
          ))}
        </ul>
        <Typography variant="body-normal" color="gray" noMargin>
          What to do next: remove {table.id} from {n === 1 ? 'this model' : 'these models'}, or ask {n === 1 ? 'its author' : 'their authors'} to. Then run this statement again.
          {drop ? '' : ' Adding a column or an index is still allowed.'}{' '}
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              store.setDialog(null);
              store.go({ kind: 'table', id: table.id, tab: 'dependents' });
            }}
          >
            See which columns each model uses
          </Link>
        </Typography>
      </div>
    );
  }
  return (
    <div className={styles.blocked}>
      <Alert
        dismissible={false}
        status="warning"
        variant="section-multiline"
        message={
          drop
            ? `${table.id} cannot be dropped yet. ${n} ${n === 1 ? 'model' : 'models'} in ThoughtSpot ${n === 1 ? 'uses' : 'use'} it.`
            : `This change is not allowed yet. ${n} ${n === 1 ? 'model' : 'models'} in ThoughtSpot ${n === 1 ? 'uses' : 'use'} ${table.id}.`
        }
      />
      <div className={styles.blockedHead}>
        <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
          {n === 1 ? 'Model' : 'Models'} that {n === 1 ? 'uses' : 'use'} {table.id}
        </Typography>
        {n > MODELS_SHOWN && (
          <Button variant="tertiary" size="small" aria-expanded={all} onClick={() => setAll((a) => !a)}>
            {all ? 'Show fewer' : `Show all ${n}`}
          </Button>
        )}
      </div>
      <ul className={styles.models}>
        {models.map((m) => (
          <li key={m}>
            <Link
              href="#"
              onClick={(e) => {
                e.preventDefault();
                store.say(`${m} opens in Data workspace. Not part of this prototype.`);
              }}
            >
              {m}
            </Link>
          </li>
        ))}
        {!all && n > MODELS_SHOWN && (
          <li>
            <Typography variant="body-normal" color="gray-light" as="span" noMargin>
              and {n - MODELS_SHOWN} more
            </Typography>
          </li>
        )}
      </ul>
      <Typography variant="body-normal" color="gray" noMargin>
        What to do next: remove {table.id} from {n === 1 ? 'this model' : 'these models'}, or ask {n === 1 ? 'its owner' : 'their owners'} to. Then run this statement again.
        {drop ? '' : ' Adding a column or an index is still allowed.'}{' '}
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault();
            store.setDialog(null);
            store.go({ kind: 'table', id: table.id, tab: 'dependents' });
          }}
        >
          See which columns each model uses
        </Link>
      </Typography>
    </div>
  );
};

/**
 * Table DDL. One statement at a time: CREATE TABLE, ALTER TABLE or DROP TABLE. The statement is
 * checked as it is typed, so the line under the box says what Run will do, or why it cannot,
 * before anyone clicks Run. ALTER and DROP are refused when ThoughtSpot models depend on the table.
 *
 * How a statement is started (`ddlOptionOf(store)`):
 *   links  the PM's four text links under the box (Phase 1 and Exploration 1)
 *   d      start from the table (Exploration 2): the dialog only creates; a table's own menu opens
 *          it for that table (`table`, `start`). The first blank is selected and Tab moves to the next.
 * The check, Run, the blocked case and Source are the same in both. Options A, B and C were
 * rejected on 16 Dec and are removed.
 */
export const TableDdlModal: React.FC<{ store: Store; preset?: string; table?: string; start?: 'col' | 'idx' | 'drop' | 'alter' }> = ({ store, preset, table, start }) => {
  const option = ddlOptionOf(store);
  const fixes = hasFixes(store.exploration);
  const r2 = hasRound2(store.exploration);
  /** Exploration 2: nothing reads as an error until the person has typed. */
  const [touched, setTouched] = useState(false);
  const blanksOn = option === 'd';

  // Opened from a table (start from the table): that table's statement, with its name in place.
  const first = useMemo(
    () => (option === 'd' && table && start === 'alter' ? { ddl: `ALTER TABLE ${table} `, blanks: [] as string[] } : option === 'd' && table && start ? starterFor(start as 'col' | 'idx' | 'drop', table) : { ddl: preset ?? '', blanks: [] as string[] }),
    // Read once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [ddl, setDdl] = useState(first.ddl);
  const [src, setSrc] = useState('');
  /** Blanks not visited yet (start from the table). */
  const [pending, setPending] = useState<string[]>(first.blanks);
  const box = useRef<HTMLTextAreaElement>(null);
  const layer = useRef<HTMLPreElement>(null);

  // The check: the statement run against the current tables, with nothing stored.
  const res = useMemo(() => (ddl.trim() ? runDdl(store.tables, ddl, src) : null), [store.tables, ddl, src]);
  // Exploration 2: a template's stand-in names (column_name) are not something to run.
  const standIns = fixes ? PLACEHOLDERS.filter((w) => new RegExp(`\\b${w}\\b`).test(ddl)) : [];
  const canRun = !!res && !res.err && standIns.length === 0;
  // Exploration 2: the table whose models refuse this statement, if that is the reason.
  const blockedTable = fixes && res && res.err !== undefined ? store.tables.find((t) => t.deps.length > 0 && res.err === used(t)) : undefined;

  // Exploration 3 (blind test, round 2, task 5): a statement that destroys data is not shown as a
  // harmless success. Dropping a table or a column takes its data with it and cannot be undone.
  const destructive = r2 && canRun && !!res && res.err === undefined && /^Drops (table|column) /.test(res.pre);
  /** Exploration 3: a statement that takes something away without destroying data (disconnect an Iceberg table). */
  const removes = r2 && canRun && !!res && res.err === undefined && /^Disconnects /.test(res.pre);

  const focusBox = () => {
    const el = box.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  };

  /** Selects the next blank of `blanks` in `text`. False when none is left. */
  const selectBlank = (text: string, blanks: string[]): boolean => {
    const el = box.current;
    const next = findBlanks(text, blanks)[0];
    if (!el || !next) {
      setPending([]);
      return false;
    }
    el.focus();
    el.setSelectionRange(next.range.start, next.range.end);
    setPending(blanks.slice(blanks.indexOf(next.blank) + 1));
    return true;
  };

  useEffect(() => {
    if (!selectBlank(first.ddl, first.blanks)) focusBox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Puts a starting statement in the box. */
  const use = (s: { ddl: string; blanks: string[] }) => {
    setDdl(s.ddl);
    // After the new statement is in the box.
    requestAnimationFrame(() => {
      if (!blanksOn || !selectBlank(s.ddl, s.blanks)) focusBox();
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    // Tab goes to the next blank while one is left. After that it leaves the box as usual.
    if (blanksOn && pending.length && selectBlank(ddl, pending)) e.preventDefault();
  };

  const close = () => store.setDialog(null);

  const run = () => {
    const r = runDdl(store.tables, ddl, store.exploration === 'phase1' ? normSrc(src) : 'Table DDL');
    if (r.err !== undefined || !canRun) return;
    store.setTables(r.tables);
    const rn = r.rename;
    if (rn) {
      // A renamed table keeps its queries, its loads and its open page.
      store.setQueries((qs) => qs.map((q) => (q.tables.includes(rn.from) ? { ...q, tables: q.tables.map((x) => (x === rn.from ? rn.to : x)) } : q)));
      store.setLoads((ls) => ls.map((l) => (l.table === rn.from ? { ...l, table: rn.to } : l)));
    }
    const v = store.view;
    // Review, 16 Dec: a new table is empty, so the next thing to do is load it. The exploration
    // opens Load data for it straight away, in place of the toast that only said to.
    if (r.created && hasReview(store.exploration)) {
      if ((v.kind === 'agentdb' || v.kind === 'objects')) store.go({ kind: 'agentdb', tab: 'tables' });
      store.setDialog({ kind: 'load', table: r.created, created: true });
      return;
    }
    store.setDialog(null);
    if (fixes) {
      // Exploration 2 (blind test, round 1, task 4: after Run nothing on screen said what happened).
      // The message says what was done, in the engine's own words, and stays at the foot of the
      // window; the changed table is scrolled to and marked in the list, and can be opened from the message.
      const done = pastOf(r.pre, r.msg);
      const target = rn ? rn.to : readStatement(ddl).table;
      const gone = !target || !r.tables.some((t) => t.id === target);
      if (gone) {
        // Dropped: back to the list, which is one table shorter.
        if (v.kind === 'agentdb' || v.kind === 'table') store.go({ kind: 'agentdb', tab: 'tables' });
        store.say(done, { type: 'success' });
        return;
      }
      // Exploration 5 (designer's rulings, 17 Dec): a column just added is marked where the columns
      // show: AgentDB properties in 5, the Columns grid in 6. The toast links there only when the
      // person is somewhere else.
      const addedCol = hasSystem(store.exploration) ? /\badd\s+column\s+`?(\w+)`?/i.exec(ddl)?.[1] : undefined;
      if (addedCol) {
        const colTab: TableTab = hasOneGrid(store.exploration) ? 'columns' : 'agentdb';
        const showCol = () => {
          store.go({ kind: 'table', id: target, tab: colTab });
          store.setFlash({ id: target, kind: 'changed', col: addedCol });
        };
        const inView = v.kind === 'table' && v.id === target && v.tab === colTab;
        if (inView) {
          store.setFlash({ id: target, kind: 'changed', col: addedCol });
          store.say(done, { type: 'success' });
          return;
        }
        if ((v.kind === 'agentdb' || v.kind === 'objects')) {
          store.go({ kind: 'agentdb', tab: 'tables' });
          store.setFlash({ id: target, kind: 'changed' });
        }
        store.say(done, { type: 'success', action: { label: 'View column', run: showCol } });
        return;
      }
      if ((v.kind === 'agentdb' || v.kind === 'objects')) {
        store.go({ kind: 'agentdb', tab: 'tables' });
        store.setFlash({ id: target, kind: 'changed' });
        store.say(done, { type: 'success', action: { label: 'Open table', run: () => store.go({ kind: 'table', id: target, tab: 'columns' }) } });
        return;
      }
      if (rn && v.kind === 'table' && v.id === rn.from) store.go({ ...v, id: rn.to });
      const onColumns = v.kind === 'table' && v.tab === 'columns';
      store.say(done, { type: 'success', action: v.kind === 'table' && !onColumns ? { label: 'View columns', run: () => store.go({ kind: 'table', id: target, tab: 'columns' }) } : undefined });
      return;
    }
    if (v.kind === 'agentdb') store.go({ kind: 'agentdb', tab: 'tables' });
    else if (rn && v.kind === 'table' && v.id === rn.from) store.go({ ...v, id: rn.to });
    store.say(r.msg);
  };

  // Start from the table: the title and the table line follow the statement, so they always name the table Run acts on.
  const read = readStatement(ddl);
  const empty = !ddl.trim();
  const kind: StatementKind = read.kind ?? (empty && table && start ? (start === 'drop' ? 'DROP' : 'ALTER') : 'CREATE');
  const subject = option === 'd' && kind !== 'CREATE' ? store.table(read.table ?? (empty ? (table ?? '') : '')) : undefined;
  const creating = option === 'd' && kind === 'CREATE';
  // Exploration 2: the title says what Run will do to which table, in the menu's own words
  // ("Add a column to orders"), not "Alter orders" for every change.
  const whom = subject ? subject.id : 'a table';
  const v2 = hasV2(store.exploration);
  const title =
    option !== 'd'
      ? 'Table DDL'
      : kind === 'CREATE'
        ? v2 ? 'Create a table for your ETL tool' : 'Create a table'
        : !fixes
          ? `${kind === 'DROP' ? 'Drop' : 'Alter'} ${whom}`
          : kind === 'DROP'
            ? `${subject?.iceberg ? 'Disconnect' : 'Drop'} ${whom}`
            : start === 'alter'
              ? `Alter ${whom}`
            : /\badd\s+column\b/i.test(ddl)
              ? `Add a column to ${whom}`
              : /\badd\s+index\b/i.test(ddl)
                ? `Add an index to ${whom}`
                : `Change ${whom}`;
  // Exploration 2: the first line says whether the dialog does something, and when.
  const lede = !fixes || blockedTable
    ? null
    : option !== 'd'
      ? 'Run creates, changes or drops a table straight away. The line under the box says what Run will do before you click it.'
      : kind === 'CREATE'
        ? 'Run creates the table straight away. It starts empty, and the next step shows how to load it.'
        : kind === 'DROP'
          ? subject?.iceberg
            ? `Run removes ${whom} from ${hasV2(store.exploration) ? 'ThoughtSpot' : 'AgentDB'}. The Iceberg table itself is not touched.`
            : r2
              ? // Exploration 3: the warning itself is the yellow line under the box, so it is said once.
                `Run drops ${whom} straight away. Read the warning under the box before you click it.`
              : `Run removes ${whom} and all its data straight away. This cannot be undone.`
          : `Run changes ${whom} straight away. The line under the box says what Run will do before you click it.`;

  const marks = blanksOn ? findBlanks(ddl, pending).map((b) => b.range) : [];

  const editor = (
    <>
      <div className={fixes && option === 'd' && kind !== 'CREATE' ? `${styles.editor} ${styles.editorShort}` : styles.editor}>
        <pre ref={layer} aria-hidden="true">
          <Coloured text={ddl} marks={marks} />
          {'\n'}
        </pre>
        <textarea
          id="agentdb-ddl-statement"
          ref={box}
          value={ddl}
          onChange={(e) => {
            setDdl(e.target.value);
            setTouched(true);
            if (e.target.value === '') {
              setPending([]);
            }
          }}
          onKeyDown={onKeyDown}
          onScroll={(e) => {
            // The highlighted layer follows the text box.
            const p = layer.current;
            if (!p) return;
            p.scrollTop = e.currentTarget.scrollTop;
            p.scrollLeft = e.currentTarget.scrollLeft;
          }}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label="Statement"
          placeholder="CREATE TABLE invoices ( … )"
        />
        {marks.length > 0 && (
          <div className={styles.tabHint}>
            <Typography variant="footnote" color="gray-light" noMargin>
              Tab: next blank
            </Typography>
          </div>
        )}
      </div>
      {fixes ? (
        // Exploration 2: the line keeps room for two lines, so the dialog does not jump as the
        // message changes. Nothing is red before the person has typed (blind test, round 1, task 4),
        // a template's stand-in names are asked for by name, and a refusal lists the models.
        <div className={blockedTable ? undefined : r2 ? `${styles.check} ${styles.checkTall} ${styles.checkRoom}` : `${styles.check} ${styles.checkTall}`} aria-live="polite">
          {!res ? null : standIns.length ? (
            <Typography variant="body-normal" color="gray" noMargin>
              Replace {standIns.join(' and ')} with your own {standIns.length === 1 ? 'name' : 'names'}. Then this line says what Run will do.
            </Typography>
          ) : blockedTable ? (
            <Blocked store={store} table={blockedTable} drop={kind === 'DROP'} />
          ) : res.err !== undefined && !touched ? (
            <Typography variant="body-normal" color="gray" noMargin>
              Finish the statement. Then this line says what Run will do.
            </Typography>
          ) : destructive && res.err === undefined ? (
            // Exploration 3: Radiant's warning Alert, not green text. The Run button turns red with it.
            <div className={styles.wide}>
              <Alert dismissible={false} status="warning" variant="section-multiline" message={res.pre} />
            </div>
          ) : (
            <Typography variant="body-normal" color={res.err !== undefined ? 'failure' : removes ? 'base' : 'success'} noMargin>
              {res.err !== undefined ? res.err : res.pre}
            </Typography>
          )}
        </div>
      ) : (
      <div className={styles.check} aria-live="polite">
        {res && (
          <Typography variant="body-normal" color={res.err !== undefined ? 'failure' : 'success'} noMargin>
            {res.err !== undefined ? res.err : res.pre}
          </Typography>
        )}
      </div>
      )}
    </>
  );

  /** Start from the table: one way to begin, on the Statement label's row, at the right. */
  const action = creating ? (
    <Button variant="tertiary" size="small" onClick={() => use(starter('create'))}>
      Start from an example
    </Button>
  ) : start === 'alter' && table && kind === 'ALTER' ? (
    // Exploration 3: the menu has one Alter table, so the two common changes are started from here.
    <>
      <Button variant="tertiary" size="small" onClick={() => use(starterFor('col', table))}>
        Add a column
      </Button>
      <Button variant="tertiary" size="small" onClick={() => use(starterFor('idx', table))}>
        Add an index
      </Button>
    </>
  ) : null;

  const statement = (
    <div className={styles.field}>
      <FormControl label="Statement" htmlFor="agentdb-ddl-statement">
        {editor}
      </FormControl>
      {action && <div className={styles.fieldAction}>{action}</div>}
    </div>
  );

  const help =
    option === 'links' ? (
      <Typography variant="footnote" color="gray-light" as="div" noMargin>
        {RULES} Start from:
        <span className={styles.templates}>
          {TEMPLATES.map((t) => (
            <Link
              key={t.id}
              href="#"
              size="small"
              onClick={(e) => {
                e.preventDefault();
                setDdl(t.ddl);
                // After the new statement is in the box.
                requestAnimationFrame(focusBox);
              }}
            >
              {t.label}
            </Link>
          ))}
        </span>
      </Typography>
    ) : (
      <Typography variant="footnote" color="gray-light" as="div" noMargin>
        {option !== 'd'
          ? RULES
          : kind === 'CREATE'
            ? `One CREATE TABLE statement. Keys, indexes and partitioning go in the statement. To change or drop a table, open its menu in the tables list.${
                // Exploration 3 (round 2, tasks 3 and 12): the empty brackets looked like a typo.
                r2 && /AUTO\s+PARTITION[\s\S]*\)\s*\(\s*\)/i.test(ddl) ? ' The empty () after AUTO PARTITION is part of the syntax: no partitions are listed, they are made as data arrives.' : ''
              }`
            : kind === 'DROP'
              ? fixes && blockedTable
                ? 'One statement at a time.'
                : 'One statement at a time. A table that ThoughtSpot models use cannot be dropped.'
              : 'One statement at a time. ALTER TABLE runs ADD COLUMN, DROP COLUMN, MODIFY COLUMN, ADD INDEX, DROP INDEX and RENAME.'}
      </Typography>
    );

  // Source is for CREATE only. Start from the table leaves it out when the dialog is about a table that exists.
  // Exploration 10 (blind test, round 3): no free-text Source label; it read as where the table lives.
  // Designer's feedback, 23 Dec: a table's source is its type (Table DDL, CSV, Iceberg); no free-text Source outside Phase 1.
  const showSource = store.exploration === 'phase1' && !v2 && (option !== 'd' || kind === 'CREATE');

  return (
    <Modal
      isOpen
      onClose={close}
      title={title}
      size="M2"
      footer={
        <ModalFooter
          secondaryAction={
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
          }
          primaryAction={
            <Button variant="primary" onClick={run} disabled={!canRun} className={destructive ? shared.danger : undefined} aria-label={destructive ? 'Run. This cannot be undone.' : undefined}>
              Run
            </Button>
          }
        />
      }
    >
      <Vertical gap={spacing.E}>
        {/* Exploration 10: where the data goes, and the two steps, before anything is typed. Placeholder words. */}
        {v2 && kind === 'CREATE' && (
          <Typography variant="body-normal" color="gray" noMargin>
            The table is stored in ThoughtSpot, and your ETL tool loads it. Two steps: create the table here, then give your tool the load details.
          </Typography>
        )}
        {lede && (
          <Typography variant="body-normal" color="gray" noMargin>
            {lede}
          </Typography>
        )}
        {subject && (
          <div className={styles.subject}>
            <Icon name="table" size="s" aria-hidden />
            <span className={styles.subjectName}>{subject.id}</span>
            <Typography variant="footnote" color="gray-light" as="span" noMargin>
              {v2 ? (madeOf(subject) === 'iceberg' ? 'Iceberg table, in your lake' : `${madeOf(subject) === 'csv' ? 'CSV table' : 'Table DDL'}, stored in ThoughtSpot`) : subject.source}, {subject.rows} rows. {subject.deps.length ? `Used by ${subject.deps.length} ${subject.deps.length === 1 ? 'model' : 'models'}.` : 'No model uses it.'}
            </Typography>
          </div>
        )}

        <Vertical gap={spacing.B}>
          {statement}
          {help}
        </Vertical>

        {showSource && (
          <div className={fixes ? styles.sourceWide : styles.source}>
            <TextInput
              label={fixes ? 'Source (optional)' : 'Source'}
              list="agentdb-ddl-sources"
              autoComplete="off"
              placeholder={fixes ? undefined : 'Pick one or type your own'}
              value={src}
              onChange={(e) => setSrc(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canRun) {
                  e.preventDefault();
                  run();
                }
              }}
              disabled={!isCreate(ddl)}
            />
            {fixes && (
              <Typography variant="footnote" color="gray-light" noMargin className={styles.sourceHelp}>
                A label for where the data comes from, such as Snowflake or a pipeline name. It shows in the Source column.
              </Typography>
            )}
            <datalist id="agentdb-ddl-sources">
              {SOURCES.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </div>
        )}
      </Vertical>
    </Modal>
  );
};

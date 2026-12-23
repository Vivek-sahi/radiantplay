// The Table DDL statement checker and runner, ported from the PM prototype (v7: runDdl and its helpers).
// CREATE TABLE, ALTER TABLE and DROP TABLE only, one statement at a time. Messages are v7's, word for word.
import { madeOf, newTable, type AgentTable, type Col, type Idx } from '../../data/tables';
import { NOW, stamp } from '../../lib/format';

/** What the Source field offers. Any other name can be typed. */
export const SOURCES = ['Snowflake', 'Databricks', 'CSV'];

const KNOWN = ['Snowflake', 'Databricks', 'CSV', 'BigQuery', 'Redshift', 'Iceberg', 'Kafka', 'S3', 'Postgres', 'MySQL'];

/** Empty means Unspecified. Known names take their usual spelling; anything else is kept as typed. */
export function normSrc(v: string): string {
  const x = v.trim();
  if (!x) return 'Unspecified';
  return KNOWN.find((k) => k.toLowerCase() === x.toLowerCase()) || x;
}

/** Source applies to CREATE only (an empty box counts as CREATE). */
export const isCreate = (v: string): boolean => !v.trim() || /^\s*create\b/i.test(v);

/** The starter statement and the three other templates. */
export const TEMPLATES: { id: string; label: string; ddl: string }[] = [
  {
    id: 'create',
    label: 'Create',
    ddl: "CREATE TABLE invoices (\n  invoice_id BIGINT NOT NULL,\n  issued_on DATE NOT NULL,\n  customer_id BIGINT,\n  amount DOUBLE,\n  INDEX idx_customer (customer_id) USING INVERTED\n)\nUNIQUE KEY (invoice_id, issued_on)\nAUTO PARTITION BY RANGE (date_trunc(issued_on, 'month')) ()\nDISTRIBUTED BY HASH (invoice_id) BUCKETS AUTO",
  },
  { id: 'col', label: 'Add column', ddl: 'ALTER TABLE table_name ADD COLUMN column_name VARCHAR(255)' },
  { id: 'idx', label: 'Add index', ddl: 'ALTER TABLE table_name ADD INDEX idx_name (column_name) USING INVERTED' },
  { id: 'drop', label: 'Drop', ddl: 'DROP TABLE table_name' },
];

export type DdlResult =
  | { err: string }
  | {
      err?: undefined;
      /** The toast after Run. */
      msg: string;
      /** The check line: what Run will do. */
      pre: string;
      /** The tables after the statement. */
      tables: AgentTable[];
      /** Set by CREATE TABLE: the new table's name. */
      created?: string;
      /** Set by ALTER TABLE ... RENAME, so queries, loads and the open page can follow. */
      rename?: { from: string; to: string };
    };

function splitTop(v: string): string[] {
  const out: string[] = [];
  let d = 0;
  let cur = '';
  for (const c of v) {
    if (c === '(') d++;
    else if (c === ')') d--;
    if (c === ',' && d === 0) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

function parenBody(v: string, from: number): [string, number] | null {
  const a = v.indexOf('(', from);
  if (a < 0) return null;
  let d = 0;
  for (let i = a; i < v.length; i++) {
    if (v[i] === '(') d++;
    else if (v[i] === ')') {
      d--;
      if (d === 0) return [v.slice(a + 1, i), i + 1];
    }
  }
  return null;
}

const COLRE = /^`?(\w+)`?\s+([a-z0-9_]+(?:\s*\([^)]*\))?)\s*([\s\S]*)$/i;

/** v7 keeps whatever follows the type as text; here a column only records NOT NULL. */
function colDef(m: RegExpExecArray): Col {
  const rest = m[3].replace(/\s+/g, ' ').trim();
  return { name: m[1].toLowerCase(), type: m[2].toUpperCase().replace(/\s+/g, ''), notNull: /\bNOT\s+NULL\b/i.test(rest), semantic: '' };
}

function idxDef(p: string): Idx | null {
  const m = /^(?:add\s+)?index\s+`?(\w+)`?\s*\(([^)]*)\)(?:\s+using\s+(\w+))?/i.exec(p);
  return m ? { name: m[1], column: m[2].replace(/`/g, '').replace(/\s+/g, ' ').trim(), using: m[3] ? m[3].toUpperCase() : '' } : null;
}

/** Why a change is refused: the models that depend on the table. First two, then a count. */
export function used(t: AgentTable): string {
  const d = t.deps;
  return `${t.id} is used by ${d.length} model${d.length === 1 ? '' : 's'} in ThoughtSpot (${
    d.length <= 3 ? d.join(', ') : `${d.slice(0, 2).join(', ')} and ${d.length - 2} more`
  }), so this change is not allowed.`;
}

/**
 * Checks and runs one statement against `tables`, without changing them. The same call serves the
 * check line (the result is read and dropped) and Run (the returned tables are stored).
 */
export function runDdl(tables: AgentTable[], text: string, src: string): DdlResult {
  const v = text.trim().replace(/;\s*$/, '');
  const tn = '`?(?:\\w+`?\\.`?)?(\\w+)`?';
  const T = (id: string) => tables.find((t) => t.id === id);
  let m: RegExpExecArray | null;
  /** PRD 4.4: the SQL editor is only for Table DDL tables. */
  const notDdl = (t: AgentTable): string | null =>
    t.warehouse
      ? `${t.id} is a warehouse table. Change it in the warehouse.`
      : madeOf(t) === 'iceberg'
        ? `${t.id} is an Iceberg table. It is managed in its connection.`
        : madeOf(t) === 'csv'
          ? `${t.id} is a CSV table. Its structure comes from its file; load a new file, or delete it from its page.`
          : null;

  if (/;/.test(v)) return { err: 'One statement at a time.' };

  if ((m = new RegExp(`^create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?${tn}`, 'i').exec(v))) {
    const name = m[1].toLowerCase();
    if (T(name)) return { err: `Table ${name} already exists.` };
    const pb = parenBody(v, m[0].length);
    if (!pb) return { err: 'Finish the column list.' };
    const cols: Col[] = [];
    const idx: Idx[] = [];
    splitTop(pb[0]).forEach((p) => {
      const im = idxDef(p);
      if (im) {
        idx.push(im);
        return;
      }
      const cm = COLRE.exec(p);
      if (cm) cols.push(colDef(cm));
    });
    if (!cols.length) return { err: 'Finish the column list.' };
    const bad = idx.find((i) => i.column.split(',').some((c) => !cols.some((x) => x.name === c.trim().toLowerCase())));
    if (bad) return { err: `Index ${bad.name} names a column that is not in the table.` };
    const tail = v
      .slice(pb[1])
      .split(/\n/)
      .map((x) => x.trim())
      .filter(Boolean)
      .join('\n');
    const at = stamp(NOW);
    const t = newTable({ id: name, source: src, made: 'ddl', rows: '0', size: '0 B', created: at, modified: at, loaded: '', cols, idx, tail });
    return {
      msg: `${name} created. Use Load data to fill it.`,
      pre:
        `Creates table ${name}: ${cols.length} column${cols.length === 1 ? '' : 's'}` +
        (idx.length ? `, ${idx.length}${idx.length === 1 ? ' index' : ' indexes'}` : '') +
        (/partition\s+by/i.test(tail) ? ', partitioned' : '') +
        '.',
      tables: [...tables, t],
      created: name,
    };
  }

  if ((m = new RegExp(`^alter\\s+table\\s+${tn}(?:\\s+([\\s\\S]+))?$`, 'i').exec(v))) {
    const name = m[1].toLowerCase();
    const t = T(name);
    const c = (m[2] || '').trim();
    if (!t) return { err: `Table ${name} does not exist.` };
    if (notDdl(t)) return { err: notDdl(t)! };
    /** The table with the change applied and its modified time moved to now. */
    const done = (change: Partial<AgentTable>, msg: string, pre: string, rename?: { from: string; to: string }): DdlResult => ({
      msg,
      pre,
      rename,
      tables: tables.map((x) => (x === t ? { ...t, ...change, modified: stamp(NOW) } : x)),
    });
    const altered = `${name} altered. Its DDL is updated.`;
    let a: RegExpExecArray | null;

    if ((a = /^add\s+column\s+([\s\S]+)$/i.exec(c)) && (a = COLRE.exec(a[1]))) {
      const d = colDef(a);
      if (t.cols.some((x) => x.name === d.name)) return { err: `Column ${d.name} already exists in ${name}.` };
      return done({ cols: [...t.cols, d] }, altered, `Adds column ${d.name} to ${name}. No model is affected.`);
    }
    if ((a = /^drop\s+column\s+`?(\w+)`?\s*$/i.exec(c))) {
      const n = a[1].toLowerCase();
      if (!t.cols.some((x) => x.name === n)) return { err: `Column ${n} does not exist in ${name}.` };
      if (new RegExp(`\\b${n}\\b`).test(t.tail)) return { err: `${n} is a key or partition column of ${name}.` };
      if (t.deps.length) return { err: used(t) };
      return done(
        { cols: t.cols.filter((x) => x.name !== n), idx: t.idx.filter((x) => x.column !== n) },
        altered,
        `Drops column ${n} from ${name} and its data. No model uses this table.`,
      );
    }
    if ((a = /^modify\s+column\s+([\s\S]+)$/i.exec(c)) && (a = COLRE.exec(a[1]))) {
      const d = colDef(a);
      if (!t.cols.some((x) => x.name === d.name)) return { err: `Column ${d.name} does not exist in ${name}.` };
      if (t.deps.length) return { err: used(t) };
      return done({ cols: t.cols.map((x) => (x.name === d.name ? d : x)) }, altered, `Changes column ${d.name} of ${name}. No model uses this table.`);
    }
    const ix = /^add\s/i.test(c) ? idxDef(c) : null;
    if (ix) {
      if (t.idx.some((x) => x.name === ix.name)) return { err: `Index ${ix.name} already exists on ${name}.` };
      if (ix.column.split(',').some((x) => !t.cols.some((y) => y.name === x.trim().toLowerCase())))
        return { err: `Index ${ix.name} names a column that is not in ${name}.` };
      return done({ idx: [...t.idx, ix] }, altered, `Adds index ${ix.name} to ${name}. No model is affected.`);
    }
    if ((a = /^drop\s+index\s+`?(\w+)`?\s*$/i.exec(c))) {
      const n = a[1];
      if (!t.idx.some((x) => x.name === n)) return { err: `Index ${n} does not exist on ${name}.` };
      return done({ idx: t.idx.filter((x) => x.name !== n) }, altered, `Drops index ${n} from ${name}. No model is affected.`);
    }
    if ((a = /^rename\s+`?(\w+)`?\s*$/i.exec(c))) {
      const n = a[1].toLowerCase();
      if (T(n)) return { err: `Table ${n} already exists.` };
      if (t.deps.length) return { err: used(t) };
      return done({ id: n }, `${name} renamed to ${n}.`, `Renames ${name} to ${n}.`, { from: name, to: n });
    }
    return { err: 'Finish the statement. ALTER TABLE runs ADD COLUMN, DROP COLUMN, MODIFY COLUMN, ADD INDEX, DROP INDEX and RENAME.' };
  }

  if ((m = new RegExp(`^drop\\s+table\\s+(?:if\\s+exists\\s+)?${tn}\\s*$`, 'i').exec(v))) {
    const name = m[1].toLowerCase();
    const t = T(name);
    if (!t) return { err: `Table ${name} does not exist.` };
    if (notDdl(t)) return { err: notDdl(t)! };
    if (t.deps.length) return { err: used(t) };
    const ext = !!t.iceberg;
    return {
      msg: name + (ext ? ' disconnected.' : ' dropped.'),
      pre: ext ? `Disconnects ${name}. The Iceberg table itself is not touched.` : `Drops table ${name} and all its data. This cannot be undone.`,
      tables: tables.filter((x) => x !== t),
    };
  }

  return { err: 'Only CREATE TABLE, ALTER TABLE and DROP TABLE run here.' };
}

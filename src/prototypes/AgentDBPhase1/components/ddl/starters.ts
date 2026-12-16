// Starting statements for Table DDL when it starts from the table (Exploration 2). The statements
// are the same four as the PM's links (TEMPLATES in ddl.ts); this file adds the blanks a person
// fills in. ddl.ts is not changed.
import { TEMPLATES } from './ddl';

export type StarterId = 'create' | 'col' | 'idx' | 'drop';
export type StatementKind = 'CREATE' | 'ALTER' | 'DROP';

export type Starter = {
  id: StarterId;
  kind: StatementKind;
  ddl: string;
  /** The parts to replace, in the order they appear. Each is found in the statement as written. */
  blanks: string[];
};

const text = (id: StarterId): string => TEMPLATES.find((t) => t.id === id)!.ddl;

/** The name every table template uses where the table goes. */
const TABLE = 'table_name';

/** The example columns of the create statement: one blank, to replace with your own. */
const CREATE_COLUMNS = 'invoice_id BIGINT NOT NULL,\n  issued_on DATE NOT NULL,\n  customer_id BIGINT,\n  amount DOUBLE';

export const STARTERS: Starter[] = [
  { id: 'create', kind: 'CREATE', ddl: text('create'), blanks: ['invoices', CREATE_COLUMNS] },
  { id: 'col', kind: 'ALTER', ddl: text('col'), blanks: [TABLE, 'column_name', 'VARCHAR(255)'] },
  { id: 'idx', kind: 'ALTER', ddl: text('idx'), blanks: [TABLE, 'idx_name', 'column_name'] },
  { id: 'drop', kind: 'DROP', ddl: text('drop'), blanks: [TABLE] },
];

export const starter = (id: StarterId): Starter => STARTERS.find((s) => s.id === id)!;

/** A table's own starting statement: the real name is in it, so that blank is gone. */
export const starterFor = (id: StarterId, table: string): { ddl: string; blanks: string[] } => {
  const s = starter(id);
  return { ddl: s.ddl.replace(TABLE, table), blanks: s.blanks.filter((b) => b !== TABLE) };
};

export type Range = { start: number; end: number };

/** Where the blanks still are in `ddl`, in order. A blank that was typed over is skipped. */
export function findBlanks(ddl: string, blanks: string[]): { blank: string; range: Range }[] {
  const out: { blank: string; range: Range }[] = [];
  let from = 0;
  blanks.forEach((blank) => {
    const at = ddl.indexOf(blank, from);
    if (at < 0) return;
    out.push({ blank, range: { start: at, end: at + blank.length } });
    from = at + blank.length;
  });
  return out;
}

/** What a statement is and which table it names, read loosely. Used for the dialog's title and table line. */
export function readStatement(ddl: string): { kind: StatementKind | null; table: string | null } {
  const m = /^\s*(create|alter|drop)\s+table\s+(?:if\s+(?:not\s+)?exists\s+)?`?(?:\w+`?\.`?)?(\w+)?/i.exec(ddl);
  if (!m) {
    const k = /^\s*(create|alter|drop)\b/i.exec(ddl);
    return { kind: k ? (k[1].toUpperCase() as StatementKind) : null, table: null };
  }
  return { kind: m[1].toUpperCase() as StatementKind, table: m[2] ? m[2].toLowerCase() : null };
}

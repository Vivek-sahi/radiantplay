// How the Data workspace table page reads an AgentDB column. Ported from the PM prototype (v7).
import type { AgentTable } from '../../types';

export const AGGS = ['NONE', 'SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'COUNT_DISTINCT'];

export type Role = 'Attribute' | 'Measure';

/** The ThoughtSpot data type for a column's SQL type. */
export function tsType(t: string): string {
  if (/^(BIGINT|INT|INTEGER|SMALLINT|TINYINT|LARGEINT)/i.test(t)) return 'INT64';
  if (/^(DOUBLE|FLOAT|DECIMAL)/i.test(t)) return 'DOUBLE';
  if (/^(DATETIME|TIMESTAMP)/i.test(t)) return 'DATE_TIME';
  if (/^DATE/i.test(t)) return 'DATE';
  if (/^BOOL/i.test(t)) return 'BOOL';
  return 'VARCHAR';
}

const NUM = /^(BIGINT|INT|INTEGER|SMALLINT|TINYINT|LARGEINT|DOUBLE|FLOAT|DECIMAL)/i;

/** Numbers default to measure, ids and everything else to attribute; the person can change it. */
export const defRole = (name: string, type: string): Role =>
  NUM.test(type) && !/(^|_)(id|key|code|zip|year)$/i.test(name) ? 'Measure' : 'Attribute';

/** Dependents: each model, against the columns of the table it uses. */
export function depRows(t: AgentTable): { column: string; model: string }[] {
  const n = t.cols.length;
  const out: { column: string; model: string }[] = [];
  if (!n) return out;
  t.deps.forEach((m, i) => {
    [i % n, (i + 2) % n]
      .filter((x, j, a) => a.indexOf(x) === j)
      .forEach((x) => out.push({ column: t.cols[x].name, model: m }));
  });
  return out;
}

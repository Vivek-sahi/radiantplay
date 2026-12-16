// The query profile graph, ported from the PM prototype's profGraph (v7): the arrangement of the
// profile visualization that ships with Doris, kept to what helps compare a query here with the same
// query elsewhere.
import { fmtRows } from '../../lib/format';
import type { Query } from '../../types';

export type ProfNode = {
  i: number;
  name: string;
  type: string;
  /** Fragment, pipeline, instances. */
  f: number;
  p: number;
  inst: number;
  rows: string;
  /** Column and row in the graph. */
  c: number;
  r: number;
  /** Table, or the join side (Probe, Build). */
  sub: string;
  /** Times in microseconds. */
  max: number;
  avg: number;
  min: number;
  wait: number;
  dep: number;
  /** Longer execution: 10% of the time or more. */
  hot: boolean;
  /** The slowest operator. */
  bn: boolean;
  /** Longer wait: waits longer than it runs. */
  late: boolean;
  pid: number;
};
/** From node, to node, and 1 for an execution dependency (dashed). */
export type ProfEdge = [number, number, 1?];

/** A query has a profile when it completed, has a plan and ran longer than the threshold. */
export const hasProf = (q: Query, profMin: number): boolean => !!q.plan && q.status === 'Completed' && q.ms > profMin * 1000;

/** Microseconds, as the profile writes them. */
export function fmtT(us: number): string {
  if (us < 1) return '0 ns';
  if (us < 1000) return `${Math.round(us)} µs`;
  if (us < 1e6) return `${(us / 1000).toFixed(2)} ms`;
  return `${(us / 1e6).toFixed(2)} s`;
}

type Op = [string, string];
/** operator, fragment, pipeline, instances, share of time in percent, rows, column, row, table or role */
type Line = [Op, number, number, number, number, string, number, number, string?];

export function profGraph(q: Query): { nodes: ProfNode[]; edges: ProfEdge[] } {
  const a = q.tables[0];
  const b = q.tables[1] || a;
  const out = fmtRows(q.ret);
  const mid = fmtRows(q.ret * 2);
  const sc = fmtRows(q.scanRows);
  const RS: Op = ['RESULT SINK', 'RESULT_SINK_OPERATOR'];
  const EX: Op = ['EXCHANGE', 'EXCHANGE_OPERATOR'];
  const DS: Op = ['DATA STREAM', 'DATA_STREAM_SINK_OPERATOR'];
  const AG: Op = ['AGGREGATION', 'AGGREGATION_OPERATOR'];
  const SA: Op = ['STREAMING AGGREGATION', 'STREAMING_AGGREGATION_OPERATOR'];
  const HJ: Op = ['HASH JOIN', 'HASH_JOIN_OPERATOR'];
  const HB: Op = ['HASH JOIN', 'HASH_JOIN_SINK_OPERATOR'];
  const OS: Op = ['OLAP SCAN', 'OLAP_SCAN_OPERATOR'];
  let L: Line[];
  let E: ProfEdge[];
  if (q.plan === 'join') {
    L = [[RS, 0, 0, 1, 1.9, out, 0, 0], [EX, 0, 0, 1, 2.6, out, 0, 1], [DS, 1, 0, 3, 0.9, out, 0, 2], [AG, 1, 0, 3, 23, out, 0, 3], [EX, 1, 1, 3, 6.6, mid, 0, 4], [DS, 2, 0, 3, 1, mid, 0, 5], [SA, 2, 0, 3, 24, mid, 0, 6], [HJ, 2, 0, 3, 6.2, sc, 0, 7, 'Probe'], [OS, 2, 0, 3, 15, sc, 0, 8, b], [HB, 2, 1, 3, 3.1, '9.4M', 1, 7, 'Build'], [EX, 2, 1, 3, 1.4, '9.4M', 1, 8], [DS, 3, 0, 3, 0.4, '9.4M', 1, 9], [OS, 3, 0, 3, 14, '9.4M', 1, 10, a]];
    E = [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [7, 6], [8, 7], [9, 7, 1], [10, 9], [11, 10], [12, 11]];
  } else if (q.plan === 'agg') {
    L = [[RS, 0, 0, 1, 1.8, out, 0, 0], [EX, 0, 0, 1, 2.4, out, 0, 1], [DS, 1, 0, 3, 1.2, out, 0, 2], [AG, 1, 0, 3, 21, out, 0, 3], [EX, 1, 1, 3, 6.1, mid, 0, 4], [DS, 2, 0, 3, 1, mid, 0, 5], [SA, 2, 0, 3, 25, mid, 0, 6], [OS, 2, 0, 3, 41.5, sc, 0, 7, a]];
    E = [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [7, 6]];
  } else {
    L = [[RS, 0, 0, 1, 2.1, out, 0, 0], [EX, 0, 0, 1, 4.2, out, 0, 1], [DS, 1, 0, 3, 7.4, out, 0, 2], [OS, 1, 0, 3, 86.3, sc, 0, 3, a]];
    E = [[1, 0], [2, 1], [3, 2]];
  }
  const tot = q.ms * 1000;
  const top = Math.max(...L.map((o) => o[4]));
  const nodes = L.map((o, i): ProfNode => {
    const max = ((tot * o[4]) / 100) * 0.92;
    const scan = o[0][0] === 'OLAP SCAN';
    const wait = o[0][0] === 'EXCHANGE' ? tot * 0.41 : max * (scan ? 0.52 : 0.18);
    return {
      i,
      name: o[0][0],
      type: o[0][1],
      f: o[1],
      p: o[2],
      inst: o[3],
      rows: o[5],
      c: o[6],
      r: o[7],
      sub: o[8] || '',
      max,
      avg: o[3] > 1 ? max * 0.86 : max,
      min: o[3] > 1 ? max * 0.58 : max,
      wait,
      dep: o[8] === 'Probe' ? tot * 0.029 : 0,
      hot: o[4] >= 10,
      bn: o[4] === top,
      late: wait > max,
      pid: L.length - 1 - i,
    };
  });
  return { nodes, edges: E };
}

/**
 * Exploration 3: what each kind of step does, in a line (blind test, round 2, task 9: engine terms
 * with no gloss). These are the general meanings of the engine's operators; engineering should
 * confirm the wording. They say what a step is, not why this query was slow.
 */
const DOES: Record<string, string> = {
  'RESULT SINK': 'Hands the finished result back.',
  EXCHANGE: 'Receives rows sent from another part of the plan.',
  'DATA STREAM': 'Sends rows on to another part of the plan.',
  AGGREGATION: 'Groups rows and works out the totals.',
  'STREAMING AGGREGATION': 'Groups rows as they arrive, before the final totals.',
  'HASH JOIN': 'Matches rows from two tables.',
  'OLAP SCAN': 'Reads rows from the table.',
};
export const whatItDoes = (n: ProfNode): string => (n.type === 'HASH_JOIN_SINK_OPERATOR' ? 'Gets one table ready to be matched in the join.' : (DOES[n.name] ?? ''));

// Constants and formatters, ported from the PM prototype (v7, 11 Dec 2026).

export const DB = 'acme_retail';
export const HOST = 'acme-retail.agentdb.thoughtspot.cloud';
export const MCP_URL = 'https://spotter-mcp.thoughtspot.cloud';
export const ME = 'Priya Nair';
/** The prototype clock is fixed, so times, filters and pages always line up: 10 Dec 2026, 10:43. */
export const NOW = new Date(2026, 11, 10, 10, 43, 0).getTime();
export const PAGE = 15;
/** Semantic search is only offered on tables up to this many rows (placeholder, engineering to set). */
export const SEM_MAX = 1e6;

export type Range = '24h' | '7d' | '30d';
/** The only time ranges anywhere in AgentDB. */
export const RANGES: { id: Range; label: string; minutes: number }[] = [
  { id: '24h', label: 'Last 24 hours', minutes: 1440 },
  { id: '7d', label: 'Last 7 days', minutes: 10080 },
  { id: '30d', label: 'Last 30 days', minutes: 43200 },
];

const p2 = (n: number) => String(n).padStart(2, '0');

export function fmtSize(b: number): string {
  if (b >= 1e12) return `${(b / 1e12).toFixed(1)} TB`;
  if (b >= 1e9) return `${(b / 1e9).toFixed(1)} GB`;
  if (b >= 1e6) return `${(b / 1e6).toFixed(b >= 1e8 ? 0 : 1)} MB`;
  if (b >= 1e3) return `${Math.round(b / 1e3)} KB`;
  return `${Math.round(b)} B`;
}

export function fmtRows(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e4) return `${(n / 1e3).toFixed(1)}K`;
  return Math.round(n).toLocaleString('en-US');
}

/** Under 1 second in ms, then seconds, then minutes and seconds. */
export function fmtDur(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`;
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)} m ${s % 60} s`;
}

/** Full timestamp, as detail views show it: 12/10/2026, 10:39:42 AM. */
export function stamp(ms: number): string {
  const d = new Date(ms);
  let h = d.getHours();
  const ap = h < 12 ? 'AM' : 'PM';
  h = h % 12 || 12;
  return `${p2(d.getMonth() + 1)}/${p2(d.getDate())}/${d.getFullYear()}, ${h}:${p2(d.getMinutes())}:${p2(d.getSeconds())} ${ap}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Clock time, hours and minutes: 8:43 AM. */
export function clock(ms: number): string {
  const d = new Date(ms);
  const h = d.getHours();
  return `${h % 12 || 12}:${p2(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * Exploration 2: an exact time that reads at a glance, against the prototype clock:
 * "Today, 8:43 AM", "Yesterday, 11:58 PM", then "8 Dec, 6:02 AM".
 */
export function friendly(ms: number): string {
  const day = (t: number) => {
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };
  const days = Math.round((day(NOW) - day(ms)) / 86400000);
  const d = new Date(ms);
  const date = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${date}, ${clock(ms)}`;
}

/**
 * Exploration 3: an exact time to the second with the month as a word, so the day and the month
 * cannot be swapped by the reader (blind test, round 2: "12/10/2026" was ambiguous).
 * "10 Dec 2026, 10:41:19 AM".
 */
export function exact(ms: number): string {
  const d = new Date(ms);
  const h = d.getHours();
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${h % 12 || 12}:${p2(d.getMinutes())}:${p2(d.getSeconds())} ${h < 12 ? 'AM' : 'PM'}`;
}

export function stampMs(v: string): number {
  const m = /^(\d+)\/(\d+)\/(\d+), (\d+):(\d+):(\d+) (AM|PM)$/.exec(v);
  if (!m) return 0;
  let h = +m[4] % 12;
  if (m[7] === 'PM') h += 12;
  return new Date(+m[3], +m[1] - 1, +m[2], h, +m[5], +m[6]).getTime();
}

/** `age` is seconds before the prototype clock. */
export const when = (ageSeconds: number): string => stamp(NOW - ageSeconds * 1000);

/** Relative time, as lists show it: "3 hours ago". Takes seconds. */
export function ago(seconds: number): string {
  const m = seconds / 60;
  const n = (v: number, u: string) => {
    const r = Math.max(1, Math.round(v));
    return `${r} ${u}${r === 1 ? '' : 's'} ago`;
  };
  if (m < 1) return 'Just now';
  if (m < 60) return n(m, 'minute');
  if (m < 1440) return n(m / 60, 'hour');
  if (m < 43200) return n(m / 1440, 'day');
  return n(m / 43200, 'month');
}

/** Relative time for a full timestamp string. */
export const agoStamp = (v: string): string => ago((NOW - stampMs(v)) / 1000);

/** "640.0K" → 640000. */
export function parseRows(v: string | number): number {
  const m = /^([\d.,]+)\s*([KMB]?)$/.exec(String(v).trim());
  if (!m) return 0;
  const mult: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9 };
  return parseFloat(m[1].replace(/,/g, '')) * (mult[m[2]] || 1);
}

export const isTextType = (type: string): boolean => /^(VARCHAR|CHAR|STRING|TEXT)/i.test(type);

/** Seeded random, so generated rows are the same on every load. */
export function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

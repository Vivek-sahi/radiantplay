// Exploration 3: how one load relates to the next load of the same table (blind test, round 2,
// task 11: a failed load at 2:00 AM and a good one at 2:04 AM were not linked, so the person had to
// work out that the table was fine). Read from the list of loads only; nothing is assumed about
// who sent the later load or why.
import type { Load } from '../../types';

/** The first load of the same table that completed after this one. */
export const laterSuccess = (loads: Load[], l: Load): Load | undefined =>
  loads.filter((x) => x.table === l.table && x.status === 'Completed' && x.age < l.age).sort((a, b) => b.age - a.age)[0];

/** The load of the same table just before this one, if it failed. */
export const failedBefore = (loads: Load[], l: Load): Load | undefined => {
  const prev = loads.filter((x) => x.table === l.table && x.age > l.age).sort((a, b) => a.age - b.age)[0];
  return prev && prev.status === 'Failed' ? prev : undefined;
};

/** "4 minutes", "2 hours", "1 day": the gap between two loads. */
export function gap(seconds: number): string {
  const n = (v: number, u: string) => {
    const r = Math.max(1, Math.round(v));
    return `${r} ${u}${r === 1 ? '' : 's'}`;
  };
  if (seconds < 3600) return n(seconds / 60, 'minute');
  if (seconds < 86400) return n(seconds / 3600, 'hour');
  return n(seconds / 86400, 'day');
}

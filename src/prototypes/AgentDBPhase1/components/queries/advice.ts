// Exploration 2: what to try after a failure, by its reason (blind test, round 1: a failed load or
// query stopped at the reason, with no next step). The reasons are the PM prototype's own; the
// advice is general and names no product feature that the sources do not have.

/** What to try after a query failed. */
export function queryAdvice(why: string): string {
  let m: RegExpExecArray | null;
  if (/rate limit/i.test(why)) return 'Run it again in a moment. If it keeps happening, spread the queries out.';
  if ((m = /No permission to read (\w+)/i.exec(why))) return `Ask the owner of ${m[1]} to share it with you. Then run the query again.`;
  if (/time limit/i.test(why)) return 'Narrow the query, for example to a shorter date range. Then run it again.';
  return 'Run the query again. If it fails the same way, send the query ID to your administrator.';
}

/** What to try after a load failed. Loads come from outside ThoughtSpot, so the retry happens there. */
export function loadAdvice(why: string): string {
  let m: RegExpExecArray | null;
  if (/timed out/i.test(why)) return 'Send the data as several smaller files. Then run the load again from your pipeline. No rows were written, so there is nothing to clean up.';
  if ((m = /column (\w+), value '([^']*)' is not a number/i.exec(why))) return `Fix the rejected rows in the source (the ${m[1]} column has '${m[2]}' where a number belongs), then send just those rows again. The other rows are already in the table.`;
  if ((m = /does not fit (\w+)/i.exec(why))) return `Fix that row in the source file, or change the type of ${m[1]}. Then run the load again from your pipeline.`;
  return 'Fix the cause, then run the load again from your pipeline.';
}

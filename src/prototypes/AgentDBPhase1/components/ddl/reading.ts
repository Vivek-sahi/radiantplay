// Exploration 3: how to read the clauses of a table's DDL that sit under its column list (blind
// test, round 2, tasks 3 and 12: "DUPLICATE KEY" sounded like duplicates were a problem, and the
// empty "()" after AUTO PARTITION looked like a typo). Only the clauses the statement has are
// explained. The meanings are the storage engine's general ones for this syntax; engineering should
// confirm the wording. Nothing here describes a ThoughtSpot feature.

export type Reading = { term: string; means: string };

export function readDdl(ddl: string): Reading[] {
  const out: Reading[] = [];
  let m: RegExpExecArray | null;
  if ((m = /\b(DUPLICATE|UNIQUE|AGGREGATE)\s+KEY\s*\(([^)]*)\)/i.exec(ddl))) {
    const model = m[1].toUpperCase();
    const key = m[2].trim();
    out.push({
      term: `${model} KEY (${key})`,
      means:
        model === 'DUPLICATE'
          ? `Rows are stored sorted by ${key}. Rows with the same ${key} are all kept: nothing is treated as a duplicate.`
          : model === 'UNIQUE'
            ? `One row is kept for each ${key}. A new row with the same ${key} replaces the old one.`
            : `Rows with the same ${key} are combined into one.`,
    });
  }
  if ((m = /\bAUTO\s+PARTITION\s+BY\s+RANGE\s*\(\s*date_trunc\(\s*(\w+)\s*,\s*'(\w+)'\s*\)\s*\)\s*\(\s*\)/i.exec(ddl))) {
    out.push({
      term: 'AUTO PARTITION BY RANGE (…) ()',
      means: `The table is split into one part for each ${m[2].toLowerCase()} of ${m[1]}. The empty () is part of the syntax: no parts are listed, they are made as data arrives.`,
    });
  }
  if ((m = /\bDISTRIBUTED\s+BY\s+HASH\s*\(([^)]*)\)\s+BUCKETS\s+(\w+)/i.exec(ddl))) {
    out.push({
      term: `DISTRIBUTED BY HASH (${m[1].trim()}) BUCKETS ${m[2].toUpperCase()}`,
      means: `Rows are spread across storage by ${m[1].trim()}.${/^auto$/i.test(m[2]) ? ' AUTO leaves the number of parts to the engine.' : ''}`,
    });
  }
  if ((m = /\bINDEX\s+\w+\s*\(([^)]*)\)\s+USING\s+INVERTED/i.exec(ddl))) {
    out.push({ term: 'INDEX … USING INVERTED', means: `An index that speeds up filters on ${m[1].trim()}.` });
  }
  return out;
}

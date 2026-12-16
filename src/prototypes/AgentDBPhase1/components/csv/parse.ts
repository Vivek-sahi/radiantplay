// Reading a CSV file, ported from the PM prototype (v7): clean, splitCsv, infer, csvParse, SAMPLE.

/**
 * The data types Upload CSV offers, named and ordered as the product's "Select type" menu, and the
 * SQL type each one becomes. Type inference (`infer`) returns the SQL type; the review step shows its label.
 */
export const CSV_TYPES: { label: string; type: string }[] = [
  { label: 'TRUE/FALSE', type: 'BOOLEAN' },
  { label: 'INTEGER', type: 'INT' },
  { label: 'LARGE INTEGER', type: 'BIGINT' },
  { label: 'DECIMAL', type: 'DOUBLE' },
  { label: 'TEXT', type: 'VARCHAR(255)' },
  { label: 'DATE', type: 'DATE' },
  { label: 'DATE_TIME', type: 'DATETIME' },
];

export type CsvCol = { name: string; type: string; sample: string };

export type CsvFile = {
  name: string;
  size: number;
  /** The file's text. Empty for the sample file. */
  text: string;
  /** Only the start of a large file was read. */
  part: boolean;
  /** The sample file: columns and rows are given, not read. */
  fixed: boolean;
  cols: CsvCol[];
  rows: number;
};

export type Separator = 'comma' | 'semi' | 'pipe' | 'space' | 'tab';
const SEP: Record<Separator, string> = { comma: ',', semi: ';', pipe: '|', space: ' ', tab: '\t' };

/** Prototype only, so reviewers can click through without a file. */
export const sampleFile = (): CsvFile => ({
  name: 'finance_city_targets.csv',
  size: 2140,
  rows: 48,
  text: '',
  part: false,
  fixed: true,
  cols: [
    { name: 'city', type: 'VARCHAR(255)', sample: 'New York' },
    { name: 'region', type: 'VARCHAR(255)', sample: 'North America' },
    { name: 'weekend_start', type: 'DATE', sample: '2026-12-04' },
    { name: 'weekend_gross_target', type: 'BIGINT', sample: '1192000' },
  ],
});

/** A file or column name as a table or column name. */
export const clean = (s: string): string =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/\.csv$/, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');

export function splitCsv(line: string, sep = ','): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

export function infer(vals: string[]): string {
  const v = vals.filter((x) => x !== '');
  if (!v.length) return 'VARCHAR(255)';
  if (v.every((x) => /^-?\d+$/.test(x))) return 'BIGINT';
  if (v.every((x) => /^-?\d*\.?\d+(e-?\d+)?$/i.test(x))) return 'DOUBLE';
  if (v.every((x) => /^(true|false)$/i.test(x))) return 'BOOLEAN';
  if (v.every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x))) return 'DATE';
  if (v.every((x) => /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(x))) return 'DATETIME';
  return 'VARCHAR(255)';
}

/**
 * Reads the file the way the two questions on the page say: header or not, and which separator.
 * Returns the file with its columns and row count, or null when it has no rows.
 */
export function parseCsv(f: CsvFile, header: boolean, separator: Separator): CsvFile | null {
  if (f.fixed) return f;
  const sep = SEP[separator];
  const lines = f.text.split(/\r?\n/).filter((l) => l.length);
  if (f.part) lines.pop();
  if (lines.length < (header ? 2 : 1)) return null;
  const first = splitCsv(lines[0], sep);
  const body = lines.slice(header ? 1 : 0, 201).map((l) => splitCsv(l, sep));
  const seen: Record<string, boolean> = {};
  const cols = first.map((h, i) => {
    let n = header ? clean(h) || `column_${i + 1}` : `column_${i + 1}`;
    if (seen[n]) n = `${n}_${i + 1}`;
    seen[n] = true;
    return {
      name: n,
      type: infer(body.map((r) => (r[i] || '').trim())),
      sample: ((body[0] && body[0][i]) || '').trim().slice(0, 40),
    };
  });
  const rows = f.part
    ? Math.max(1, Math.round(f.size / (f.text.length / lines.length)) - (header ? 1 : 0))
    : lines.length - (header ? 1 : 0);
  return { ...f, cols, rows };
}

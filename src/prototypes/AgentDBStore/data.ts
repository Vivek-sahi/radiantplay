import { ColumnTypeDef, ColumnTypeId, SampleFile, StoreTable } from './types';

/** The fixed type list (plain English — the customer never sees Doris vocabulary). */
export const COLUMN_TYPES: ColumnTypeDef[] = [
  { id: 'text', label: 'Text', widensTo: 'long-text', widenLabel: 'Long text' },
  { id: 'long-text', label: 'Long text' },
  { id: 'whole-number', label: 'Whole number', widensTo: 'big-whole-number', widenLabel: 'Big whole number' },
  { id: 'big-whole-number', label: 'Big whole number' },
  { id: 'decimal', label: 'Decimal', widensTo: 'high-precision-decimal', widenLabel: 'Allow more decimal places' },
  { id: 'high-precision-decimal', label: 'High-precision decimal' },
  { id: 'date', label: 'Date' },
  { id: 'datetime', label: 'Date & time' },
  { id: 'boolean', label: 'True / false' },
];

export const typeDef = (id: ColumnTypeId): ColumnTypeDef =>
  COLUMN_TYPES.find((t) => t.id === id) ?? COLUMN_TYPES[0];

export const typeLabel = (id: ColumnTypeId): string => typeDef(id).label;

/** Reserved words for the name-validation error state. */
export const RESERVED_WORDS = ['table', 'select', 'order', 'group', 'key', 'index', 'database'];

export const STORE_NAME = 'Meridian Retail';
export const STORE_DATABASE = 'db_meridian';

/** Sample files offered by the demo "file picker" in create-table step 2. */
export const SAMPLE_FILES: SampleFile[] = [
  {
    fileName: 'orders_export.csv',
    kind: 'CSV',
    sizeLabel: '2.4 MB',
    suggestedKeys: ['order_id', 'line_number'],
    columns: [
      { name: 'order_id', type: 'text' },
      { name: 'line_number', type: 'whole-number' },
      { name: 'customer_id', type: 'text' },
      { name: 'product_id', type: 'text' },
      { name: 'product_name', type: 'text' },
      { name: 'category', type: 'text' },
      { name: 'quantity', type: 'whole-number' },
      { name: 'unit_price', type: 'decimal' },
      { name: 'discount', type: 'decimal' },
      { name: 'order_total', type: 'decimal' },
      { name: 'currency', type: 'text' },
      { name: 'order_date', type: 'date' },
    ],
  },
  {
    fileName: 'customers_sample.csv',
    kind: 'CSV',
    sizeLabel: '890 KB',
    suggestedKeys: ['customer_id'],
    columns: [
      { name: 'customer_id', type: 'text' },
      { name: 'full_name', type: 'text' },
      { name: 'email', type: 'text' },
      { name: 'city', type: 'text' },
      { name: 'country', type: 'text' },
      { name: 'segment', type: 'text' },
      { name: 'signed_up_on', type: 'date' },
      { name: 'is_active', type: 'boolean' },
    ],
  },
  {
    fileName: 'web_sessions.parquet',
    kind: 'Parquet',
    sizeLabel: '18.2 MB',
    suggestedKeys: [],
    columns: [
      { name: 'session_id', type: 'text' },
      { name: 'visitor_id', type: 'text' },
      { name: 'started_at', type: 'datetime' },
      { name: 'duration_seconds', type: 'whole-number' },
      { name: 'pages_viewed', type: 'whole-number' },
      { name: 'device', type: 'text' },
      { name: 'referrer', type: 'text' },
      { name: 'converted', type: 'boolean' },
      { name: 'revenue', type: 'decimal' },
    ],
  },
];

/** Load sizes applied when the demo "ETL tool" loads a table, keyed by sample file; defaults otherwise. */
const LOAD_PROFILES: Record<string, { rows: number; bytes: number }> = {
  orders_export: { rows: 4_200_000, bytes: 1_932_735_283 }, // ~1.8 GB — matches the PRD's example numbers
  customers_sample: { rows: 186_000, bytes: 47_185_920 }, // ~45 MB
  web_sessions: { rows: 12_400_000, bytes: 4_617_089_843 }, // ~4.3 GB
};

export function loadProfileFor(table: StoreTable): { rows: number; bytes: number } {
  const match = Object.keys(LOAD_PROFILES).find((k) => k.startsWith(table.name) || table.name.startsWith(k.split('_')[0]));
  if (match) return LOAD_PROFILES[match];
  // Deterministic fallback sized by column count so repeat demos look stable.
  const rows = 250_000 + table.columns.length * 87_500;
  return { rows, bytes: rows * table.columns.length * 18 };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 GB';
  if (bytes >= 1_073_741_824) return `${(bytes / 1_073_741_824).toFixed(1)} GB`;
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(0)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${n}`;
}

export function formatWhen(iso: string | null): string {
  if (!iso) return '—';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* ---------- Preview rows (first 100, PRD Req 6) ---------- */

const FIRST_NAMES = ['Aria', 'Dev', 'Mira', 'Kabir', 'Lena', 'Ravi', 'Sofia', 'Tanya', 'Omar', 'Nina'];
const LAST_NAMES = ['Kapoor', 'Silva', 'Chen', 'Mehta', 'Novak', 'Osei', 'Rahman', 'Ivanov', 'Bauer', 'Rossi'];
const PRODUCTS = ['Trail Runner 2', 'Everyday Tote', 'Slim Wallet', 'Field Jacket', 'Canvas Sneaker', 'Merino Beanie', 'Commuter Pack', 'Rain Shell', 'Wool Runner', 'Weekender Duffel'];
const CATEGORIES = ['Footwear', 'Bags', 'Accessories', 'Outerwear'];
const CITIES = ['Bengaluru', 'Singapore', 'Berlin', 'Austin', 'Toronto', 'Amsterdam', 'Pune', 'Dubai', 'Lisbon', 'Sydney'];
const COUNTRIES = ['India', 'Singapore', 'Germany', 'United States', 'Canada', 'Netherlands', 'UAE', 'Portugal', 'Australia'];
const DEVICES = ['Desktop', 'Mobile', 'Tablet'];
const SEGMENTS = ['Retail', 'Wholesale', 'Online'];
const REFERRERS = ['google', 'direct', 'newsletter', 'instagram', 'affiliate'];

/** Small deterministic PRNG so the preview is stable across renders. */
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pick<T>(rand: () => number, arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

function valueFor(rand: () => number, name: string, type: ColumnTypeId, rowIndex: number): string {
  const n = name.toLowerCase();
  if (n.endsWith('_id') || n === 'id') {
    const prefix = n.replace(/_?id$/, '').slice(0, 3).toUpperCase() || 'REC';
    return `${prefix}-${10000 + rowIndex * 7 + Math.floor(rand() * 6)}`;
  }
  switch (type) {
    case 'whole-number':
    case 'big-whole-number': {
      if (n.includes('line')) return `${1 + (rowIndex % 4)}`;
      if (n.includes('quantity') || n.includes('pages')) return `${1 + Math.floor(rand() * 8)}`;
      if (n.includes('duration')) return `${30 + Math.floor(rand() * 900)}`;
      return `${Math.floor(rand() * 10000)}`;
    }
    case 'decimal':
    case 'high-precision-decimal': {
      if (n.includes('discount')) return (rand() * 0.3).toFixed(2);
      const v = 4 + rand() * 320;
      return v.toFixed(2);
    }
    case 'date': {
      const day = 1 + Math.floor(rand() * 28);
      const month = 1 + Math.floor(rand() * 9);
      return `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    case 'datetime': {
      const day = 1 + Math.floor(rand() * 28);
      const hour = Math.floor(rand() * 24);
      const min = Math.floor(rand() * 60);
      return `2026-09-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    }
    case 'boolean':
      return rand() > 0.4 ? 'true' : 'false';
    default: {
      if (n.includes('product')) return pick(rand, PRODUCTS);
      if (n.includes('category')) return pick(rand, CATEGORIES);
      if (n.includes('name')) return `${pick(rand, FIRST_NAMES)} ${pick(rand, LAST_NAMES)}`;
      if (n.includes('email')) return `${pick(rand, FIRST_NAMES).toLowerCase()}.${pick(rand, LAST_NAMES).toLowerCase()}@example.com`;
      if (n.includes('city')) return pick(rand, CITIES);
      if (n.includes('country')) return pick(rand, COUNTRIES);
      if (n.includes('device')) return pick(rand, DEVICES);
      if (n.includes('segment')) return pick(rand, SEGMENTS);
      if (n.includes('referrer')) return pick(rand, REFERRERS);
      if (n.includes('currency')) return 'USD';
      return pick(rand, ['—', 'standard', 'ok', 'default']);
    }
  }
}

/** First-100-rows preview for a loaded table. Columns added after load stay empty (PRD: "Empty for existing rows"). */
export function previewRows(table: StoreTable, emptyColumnIds: Set<string>): string[][] {
  const rand = seeded(table.name.length * 7919 + table.columns.length);
  const rows: string[][] = [];
  for (let i = 0; i < 100; i++) {
    rows.push(
      table.columns.map((col) => (emptyColumnIds.has(col.id) ? '' : valueFor(rand, col.name, col.type, i))),
    );
  }
  return rows;
}

/* ---------- Credentials fixture ---------- */

export function makeCredentials(now: string) {
  return {
    endpoint: 'meridian-retail.store.agentdb.thoughtspot.cloud',
    port: '9030',
    database: STORE_DATABASE,
    username: 'load_meridian_retail',
    password: generatePassword(),
    createdAt: now,
    revoked: false,
  };
}

export function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let out = 'agdb_';
  for (let i = 0; i < 24; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

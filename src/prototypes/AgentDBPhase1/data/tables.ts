// AgentDB tables, ported from the PM prototype's seedTables (v7).
import { ME } from '../lib/format';

/** Semantic search state of a column: off, building its index, or on. */
export type Semantic = '' | 'building' | 'on';

export type Col = { name: string; type: string; notNull: boolean; semantic: Semantic };
export type Idx = { name: string; column: string; using: string };

/** How a table was made. Exploration 4 shows it as Type and lets it decide Load data. */
export type Made = 'ddl' | 'mcp' | 'csv' | 'iceberg';

export type AgentTable = {
  /** The table name. Unique. */
  id: string;
  author: string;
  /** What the DDL declared: Snowflake, Databricks, CSV, Iceberg, any typed name, or Unspecified. */
  source: string;
  /** Display string, as the product writes it: "640.0K". */
  rows: string;
  gb: number;
  size: string;
  /** Full timestamps: 12/10/2026, 6:00:31 AM. */
  created: string;
  modified: string;
  /** Last data load, or "Queried in place" for Iceberg. */
  loaded: string;
  /** ThoughtSpot models built on this table. */
  deps: string[];
  cols: Col[];
  idx: Idx[];
  /** Everything after the closing bracket of the DDL: key, partitioning, bucketing. */
  tail: string;
  /** Iceberg tables are queried in place: no Load data, no Alter, no semantic search. */
  iceberg?: { connId: number; table: string };
  /** How the table was made. Left out on tables that predate it: see madeOf. */
  made?: Made;
  /**
   * Exploration 7: a table from a warehouse connection. A pointer: its rows stay in the warehouse
   * and every query runs there. Only Data objects lists it; AgentDB's own lists leave it out.
   */
  warehouse?: { connId: number; tags?: string[] };
};

type RawCol = [string, string, ('on' | '')?];

function mk(
  id: string, author: string, source: string, rows: string, gb: number, size: string,
  created: string, modified: string, loaded: string, model: string,
  part: [string, string] | null, idx: [string, string][], deps: string[], cols: RawCol[],
): AgentTable {
  const key = cols[0][0];
  return {
    id, author, source, rows, gb, size, created, modified, loaded, deps,
    cols: cols.map((c) => ({ name: c[0], type: c[1], notNull: c[0] === key || (!!part && c[0] === part[0]), semantic: c[2] || '' })),
    idx: idx.map((i) => ({ name: i[0], column: i[1], using: 'INVERTED' })),
    tail:
      `${model} KEY (${key})` +
      (part ? `\nAUTO PARTITION BY RANGE (date_trunc(${part[0]}, '${part[1]}')) ()` : '') +
      `\nDISTRIBUTED BY HASH (${key}) BUCKETS AUTO`,
  };
}

/** Sample tables an agent made over MCP (Exploration 4). The rest came from Table DDL, or CSV upload for campaigns. */
const BY_MCP = ['dim_customers', 'web_sessions'];

/**
 * Exploration 5 on: semantic search is unavailable on two tables only, a scenario to show. The other
 * sample tables are under the 1 million row limit. app_events and web_sessions keep their size.
 */
const SMALL: Record<string, [string, number, string]> = {
  charges: ['842.1K', 0.18, '184 MB'],
  customers: ['486.2K', 0.17, '170 MB'],
  dim_customers: ['486.2K', 0.06, '58 MB'],
  opportunity: ['212.7K', 0.49, '490 MB'],
  orders: ['918.4K', 0.63, '630 MB'],
  tickets: ['374.9K', 0.61, '610 MB'],
};

/**
 * The smaller sample tables (Exploration 5 on) have smaller loads too, so the numbers add up (blind
 * test, round 3): each load's rows and bytes are scaled by the same factor as its table.
 */
export const loadScale = (table: string): { rows: number; bytes: number } => {
  const s = SMALL[table];
  const raw = seedRaw().find((t) => t.id === table);
  if (!s || !raw) return { rows: 1, bytes: 1 };
  const num = (v: string) => {
    const m = /^([\d.]+)\s*([KMB])?$/.exec(v.trim());
    return m ? parseFloat(m[1]) * ({ K: 1e3, M: 1e6, B: 1e9 } as Record<string, number>)[m[2] ?? ''] || parseFloat(m[1]) : 0;
  };
  return { rows: num(s[0]) / num(raw.rows), bytes: s[1] / raw.gb };
};

export const seedTables = (small = false, unified = false): AgentTable[] =>
  seedRaw()
    .map((t): AgentTable => {
      const s = small ? SMALL[t.id] : undefined;
      // Smaller tables (Exploration 5 on): a data load counts as a change, so Modified and Last data load agree.
      return { ...t, ...(s ? { rows: s[0], gb: s[1], size: s[2] } : {}), ...(small && t.loaded > t.modified ? { modified: t.loaded } : {}), made: BY_MCP.includes(t.id) ? 'mcp' : t.source === 'CSV' ? 'csv' : 'ddl' };
    })
    .concat(unified ? unifiedExtras() : []);

/** The Iceberg connection Exploration 7 starts with, for its sample Iceberg table. */
export const UNIFIED_ICEBERG_CONN = 4;

/**
 * Exploration 7: Data objects lists every table, so the sample adds tables from warehouse
 * connections (pointers) and one Iceberg table (a pointer too), next to the tables ThoughtSpot holds.
 */
const unifiedExtras = (): AgentTable[] => {
  const wh = (id: string, author: string, connId: number, modified: string, cols: [string, string][], tags?: string[]): AgentTable =>
    newTable({
      id,
      author,
      source: connId === 1 ? 'Snowflake' : 'Databricks',
      rows: '',
      size: '',
      created: modified,
      modified,
      loaded: '',
      warehouse: { connId, tags },
      cols: cols.map(([name, type]) => ({ name, type, notNull: false, semantic: '' as const })),
    });
  return [
    wh('SFDC_ACCOUNT', 'Ram', 1, '12/11/2026, 9:12:40 AM', [['ID', 'VARCHAR(18)'], ['NAME', 'VARCHAR(255)'], ['INDUSTRY', 'VARCHAR(80)'], ['OWNER_ID', 'VARCHAR(18)']], ['Snowflake', 'Professional Services']),
    wh('SFDC_OPPORTUNITY', 'Ram', 1, '11/20/2026, 4:30:11 PM', [['ID', 'VARCHAR(18)'], ['ACCOUNT_ID', 'VARCHAR(18)'], ['STAGE', 'VARCHAR(40)'], ['AMOUNT', 'DOUBLE'], ['CLOSE_DATE', 'DATE']], ['Snowflake', 'Professional Services']),
    wh('EMPLOYEE_CELEBRATIONS_VIEW', 'nelson.raj', 1, '11/14/2026, 11:02:09 AM', [['EMPLOYEE_ID', 'BIGINT'], ['NAME', 'VARCHAR(255)'], ['EVENT', 'VARCHAR(80)'], ['EVENT_DATE', 'DATE']]),
    wh('MP_EVENT_DAILY', 'aastha.sharma', 2, '12/04/2026, 2:15:33 PM', [['EVENT_DATE', 'DATE'], ['EVENT_NAME', 'STRING'], ['ACCOUNT_ID', 'STRING'], ['EVENTS', 'BIGINT']]),
    wh('TS_CALLHOME_QUERY_STATS', 'Ram', 1, '10/22/2026, 8:40:00 AM', [['CLUSTER_ID', 'VARCHAR(64)'], ['QUERY_DATE', 'DATE'], ['QUERIES', 'BIGINT'], ['P95_MS', 'BIGINT']], ['Snowflake']),
    newTable({
      id: 'price_book',
      author: 'Arjun Mehta',
      source: 'Iceberg',
      made: 'iceberg',
      rows: '',
      size: '',
      created: '12/15/2026, 10:12:40 AM',
      modified: '12/15/2026, 10:12:40 AM',
      loaded: 'Queried in place',
      iceberg: { connId: UNIFIED_ICEBERG_CONN, table: 'sales.price_book' },
      cols: [['sku', 'STRING'], ['region', 'STRING'], ['list_price', 'DOUBLE'], ['valid_from', 'DATE']].map(([name, type]) => ({ name, type, notNull: false, semantic: '' as const })),
      tail: '-- Iceberg table, queried in place\n-- connection: iceberg_lake\n-- table: sales.price_book',
    }),
  ];
};

const seedRaw = (): AgentTable[] => [
  mk('account', 'Arjun Mehta', 'Snowflake', '640.0K', 1.9, '1.9 GB', '10/21/2026, 11:02:14 AM', '10/21/2026, 11:02:14 AM', '12/10/2026, 6:00:31 AM', 'UNIQUE', null, [['idx_name', 'name']], ['Accounts'], [['id', 'VARCHAR(18)'], ['name', 'VARCHAR(255)', 'on'], ['industry', 'VARCHAR(80)'], ['employees', 'BIGINT'], ['country', 'VARCHAR(80)']]),
  mk('app_events', 'Arjun Mehta', 'Databricks', '6.2B', 214, '214 GB', '10/21/2026, 11:20:45 AM', '12/04/2026, 3:40:52 PM', '12/10/2026, 10:39:42 AM', 'DUPLICATE', ['event_time', 'day'], [['idx_event_name', 'event_name']], ['Product usage', 'Engagement'], [['event_id', 'BIGINT'], ['user_id', 'BIGINT'], ['event_name', 'VARCHAR(120)'], ['event_time', 'DATETIME'], ['device', 'VARCHAR(40)'], ['properties', 'STRING']]),
  mk('campaigns', 'Priya Nair', 'CSV', '12.4K', 0.1, '100 MB', '12/09/2026, 6:19:58 PM', '12/09/2026, 6:19:58 PM', '12/09/2026, 6:20:00 PM', 'DUPLICATE', null, [], [], [['campaign_id', 'VARCHAR(255)'], ['name', 'VARCHAR(255)'], ['channel', 'VARCHAR(255)'], ['start_date', 'DATE'], ['end_date', 'DATE'], ['budget', 'DOUBLE']]),
  mk('charges', 'Arjun Mehta', 'Snowflake', '58.9M', 12.6, '12.6 GB', '10/28/2026, 2:15:09 PM', '11/12/2026, 9:48:30 AM', '12/09/2026, 9:16:40 AM', 'DUPLICATE', ['created_at', 'month'], [['idx_customer', 'customer_id']], ['Billing'], [['charge_id', 'VARCHAR(32)'], ['customer_id', 'VARCHAR(32)'], ['amount', 'DOUBLE'], ['currency', 'VARCHAR(3)'], ['created_at', 'DATETIME'], ['status', 'VARCHAR(20)']]),
  mk('customers', 'Arjun Mehta', 'Snowflake', '9.4M', 3.2, '3.2 GB', '10/21/2026, 11:05:37 AM', '11/03/2026, 5:22:11 PM', '12/10/2026, 2:00:40 AM', 'UNIQUE', null, [['idx_city', 'city']], ['Customer 360', 'Sales', 'Retention'], [['customer_id', 'BIGINT'], ['name', 'VARCHAR(255)'], ['city', 'VARCHAR(80)'], ['segment', 'VARCHAR(40)'], ['signup_date', 'DATE']]),
  mk('dim_customers', 'Priya Nair', 'Snowflake', '9.4M', 1.1, '1.1 GB', '11/05/2026, 10:31:20 AM', '11/05/2026, 10:31:20 AM', '12/10/2026, 5:32:05 AM', 'UNIQUE', null, [], ['Customer 360'], [['customer_id', 'BIGINT'], ['segment', 'VARCHAR(40)'], ['first_order_date', 'DATE'], ['lifetime_value', 'DOUBLE'], ['is_active', 'BOOLEAN']]),
  mk('opportunity', 'Arjun Mehta', 'Snowflake', '2.1M', 4.8, '4.8 GB', '10/21/2026, 11:08:02 AM', '11/18/2026, 4:12:09 PM', '12/10/2026, 6:00:58 AM', 'DUPLICATE', ['close_date', 'month'], [['idx_stage', 'stage']], ['Pipeline'], [['id', 'VARCHAR(18)'], ['account_id', 'VARCHAR(18)'], ['stage', 'VARCHAR(40)'], ['amount', 'DOUBLE'], ['close_date', 'DATE'], ['owner', 'VARCHAR(80)']]),
  mk('orders', 'Arjun Mehta', 'Snowflake', '412.8M', 28.1, '28.1 GB', '10/21/2026, 11:11:26 AM', '11/26/2026, 1:05:44 PM', '12/10/2026, 2:04:54 AM', 'DUPLICATE', ['order_date', 'month'], [['idx_region', 'region']], ['Sales', 'Customer 360', 'Retail daily', 'Finance', 'Marketing attribution', 'Inventory', 'Returns', 'Regional performance', 'Executive summary', 'Promotions', 'Supply chain', 'Forecast'], [['order_id', 'BIGINT'], ['customer_id', 'BIGINT'], ['product_id', 'BIGINT'], ['order_date', 'DATE'], ['region', 'VARCHAR(40)'], ['amount', 'DOUBLE'], ['channel', 'VARCHAR(40)']]),
  mk('tickets', 'Arjun Mehta', 'Snowflake', '188.3M', 30.7, '30.7 GB', '10/28/2026, 2:20:51 PM', '10/28/2026, 2:20:51 PM', '12/10/2026, 6:06:12 AM', 'DUPLICATE', ['opened_at', 'month'], [['idx_status', 'status']], ['Support', 'Customer 360'], [['ticket_id', 'BIGINT'], ['customer_id', 'BIGINT'], ['opened_at', 'DATETIME'], ['subject', 'VARCHAR(500)'], ['priority', 'VARCHAR(20)'], ['status', 'VARCHAR(20)'], ['resolution_hours', 'DOUBLE']]),
  mk('web_sessions', 'Arjun Mehta', 'Databricks', '1.8B', 96.2, '96.2 GB', '11/05/2026, 10:44:13 AM', '11/05/2026, 10:44:13 AM', '12/10/2026, 3:24:10 AM', 'DUPLICATE', ['started_at', 'day'], [], [], [['session_id', 'VARCHAR(36)'], ['user_id', 'BIGINT'], ['started_at', 'DATETIME'], ['source', 'VARCHAR(40)'], ['pages', 'BIGINT'], ['converted', 'BOOLEAN']]),
];

/** The table's effective DDL: what SHOW CREATE TABLE would return after every change so far. */
export function ddlOf(t: AgentTable): string {
  const lines = t.cols
    .map((c) => `  ${c.name} ${c.type}${c.notNull ? ' NOT NULL' : ''}`)
    .concat(t.idx.map((i) => `  INDEX ${i.name} (${i.column})${i.using ? ` USING ${i.using}` : ''}`));
  return `CREATE TABLE ${t.id} (\n${lines.join(',\n')}\n)${t.tail ? `\n${t.tail}` : ''}`;
}

/** A new table with the defaults the product gives it. Kept sorted by name by the store. */
export function newTable(o: Partial<AgentTable> & Pick<AgentTable, 'id' | 'cols'>): AgentTable {
  return { author: ME, source: 'Unspecified', rows: '0', gb: 0, size: '0 B', created: '', modified: '', loaded: '', deps: [], idx: [], tail: '', ...o };
}

/** How a table was made. Iceberg always wins; an older table without `made` is read from its source. */
export const madeOf = (t: AgentTable): Made => (t.iceberg ? 'iceberg' : t.made ?? (t.source === 'CSV' ? 'csv' : 'ddl'));

/** The Type column's words, by how the table was made. */
export const MADE_LABEL: Record<Made, string> = { ddl: 'Table DDL', mcp: 'MCP', csv: 'CSV upload', iceberg: 'Iceberg' };

/**
 * Exploration 7: where a table's rows live. A warehouse or Iceberg table is a pointer: ThoughtSpot
 * holds only its definition. Every other table is data ThoughtSpot holds.
 */
export type LivesIn = 'warehouse' | 'lake' | 'thoughtspot';
export const livesIn = (t: AgentTable): LivesIn => (t.warehouse ? 'warehouse' : t.iceberg ? 'lake' : 'thoughtspot');
/** A pointer: the data stays at the source and every change is made there. */
export const isPointer = (t: AgentTable): boolean => livesIn(t) !== 'thoughtspot';

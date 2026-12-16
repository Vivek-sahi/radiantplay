// Connections and the Iceberg catalog sample, ported from the PM prototype (v7): seedConns, DSRC,
// CMENU, ICE_EX, ICE_CAT and wizColsOf.

/** What an Iceberg connection needs to reach its catalog. */
export type IceCat = {
  /** Catalog URI. */
  uri: string;
  /** Warehouse. */
  wh: string;
  /** Client ID. */
  cid: string;
  /** Client secret. */
  sec: string;
  /** S3 role ARN, used when the catalog does not hand out storage credentials. */
  role: string;
  /** Use storage credentials from the catalog. */
  vend: boolean;
};

export type Conn = {
  id: number;
  name: string;
  /** Source type as the Connections list shows it: Snowflake, Iceberg, … */
  type: string;
  desc: string;
  /** CSV Data upload: Enabled or Disabled. */
  csv: string;
  policy: string;
  /** Seconds since it was last modified, before the prototype clock. */
  age: number;
  author: string;
  /** Iceberg connections only. */
  cat?: IceCat;
};

const c = (id: number, type: string, name: string, csv: string, age: number): Conn => ({
  id, type, name, desc: '', csv, policy: 'Default', age, author: 'Arjun Mehta',
});

export const seedConns = (): Conn[] => [
  c(1, 'Snowflake', 'acme_snowflake', 'Disabled', 3 * 3600),
  c(2, 'Databricks', 'acme_databricks', 'Disabled', 21 * 3600),
  c(3, 'AgentDB', 'AgentDB', 'Enabled', 2 * 86400),
];

/** The row menu of the Connections list. '-' is a divider. */
export const CMENU = ['Create configuration', 'Tags', 'Edit TML', 'Validate', '-', 'Share', 'Parameterise', '-', 'Remapping', 'Export TML', 'Update from TML', '-', 'Deactivate', 'Delete'];

/** Data sources of the create connection flow, by group. Data lake catalogs is the one addition. */
export const DSRC: [string, string[]][] = [
  ['Cloud data platforms', ['Snowflake', 'Databricks', 'Amazon Redshift', 'Google BigQuery', 'Azure Synapse', 'ClickHouse', 'Iomete']],
  ['Query engines', ['Amazon Athena', 'Dremio', 'Presto', 'Starburst', 'Trino']],
  ['Data lake catalogs', ['Iceberg']],
  ['Databases', ['Amazon Aurora MySQL', 'Amazon Aurora PostgreSQL', 'Amazon RDS MySQL', 'Amazon RDS PostgreSQL', 'Denodo', 'AgentDB', 'Google AlloyDB for PostgreSQL', 'Google Cloud SQL for MySQL', 'Google Cloud SQL for PostgreSQL', 'Google Cloud SQL for SQL Server', 'MySQL', 'Oracle', 'PostgreSQL', 'SAP HANA', 'SingleStore', 'SQL Server', 'Teradata']],
  ['Files', ['Google Sheets']],
  ['Others', ['Falcon', 'ThoughtSpot Data Cache', 'Looker', 'Mode', 'Generic Jdbc']],
];

/** The example catalog a new Iceberg connection starts with. */
export const ICE_EX: IceCat = { uri: 'https://polaris.acme.example/api/catalog', wh: 'lake', cid: 'agentdb-reader', sec: 'example-secret', role: '', vend: true };

export type IceCol = [name: string, type: string];
export type IceTable = [name: string, cols: IceCol[]];

/** The sample catalog: namespaces, their tables, their columns. */
export const ICE_CAT: [namespace: string, tables: IceTable[]][] = [
  ['sales', [
    ['returns', [['return_id', 'BIGINT'], ['order_id', 'BIGINT'], ['returned_on', 'DATE'], ['reason', 'STRING'], ['refund', 'DOUBLE']]],
    ['refunds', [['refund_id', 'BIGINT'], ['order_id', 'BIGINT'], ['refunded_on', 'DATE'], ['amount', 'DOUBLE']]],
    ['price_book', [['sku', 'STRING'], ['region', 'STRING'], ['list_price', 'DOUBLE'], ['valid_from', 'DATE']]],
  ]],
  ['marketing', [
    ['ad_spend', [['day', 'DATE'], ['channel', 'STRING'], ['campaign_id', 'BIGINT'], ['spend', 'DOUBLE']]],
    ['web_sessions_raw', [['session_id', 'STRING'], ['user_id', 'BIGINT'], ['started_at', 'DATETIME'], ['landing_page', 'STRING']]],
  ]],
  ['finance', [
    ['gl_entries', [['entry_id', 'BIGINT'], ['account', 'STRING'], ['posted_on', 'DATE'], ['amount', 'DOUBLE']]],
    ['fx_rates', [['day', 'DATE'], ['currency', 'STRING'], ['rate', 'DOUBLE']]],
  ]],
];

/** Columns of a catalog table. `key` is namespace.table. */
export function wizColsOf(key: string): IceCol[] {
  const p = key.split('.');
  return ICE_CAT.find((x) => x[0] === p[0])![1].find((t) => t[0] === p[1])![1];
}

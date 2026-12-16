// AgentDB tables, ported from the PM prototype's seedTables (v7).
import { ME } from '../lib/format';

/** Semantic search state of a column: off, building its index, or on. */
export type Semantic = '' | 'building' | 'on';

export type Col = { name: string; type: string; notNull: boolean; semantic: Semantic };
export type Idx = { name: string; column: string; using: string };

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

export const seedTables = (): AgentTable[] => [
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

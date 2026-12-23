// Queries and loads, ported from the PM prototype (v7): same generator and the same seeded random,
// so the rows are the same as v7's.
import { rng } from '../lib/format';
import { loadScale } from './tables';

/** v7 stores a running query as "In progress" and labels it Running in the filter. Here it is Running throughout. */
export type QueryStatus = 'Completed' | 'Running' | 'Failed' | 'Stopped';

/** Shape of the plan, used to draw the query profile. Empty when there is no profile (failed, running). */
export type QueryPlan = 'agg' | 'filter' | 'join' | '';

export type Query = {
  id: number;
  /** The engine's query id. */
  qid: string;
  /** Seconds before the prototype clock. */
  age: number;
  status: QueryStatus;
  user: string;
  sql: string;
  tables: string[];
  ms: number;
  scanB: number;
  scanRows: number;
  ret: number;
  mem: number;
  /** Shape of the plan, used to draw the query profile. */
  plan: QueryPlan | string;
  /** Failure reason. */
  why: string;
};

/** Round 4: 'Partly loaded' is a load that wrote some rows and rejected others. */
export type LoadStatus = 'Completed' | 'Failed' | 'Partly loaded';

export type Load = {
  id: number;
  age: number;
  status: LoadStatus;
  user: string;
  table: string;
  ms: number;
  bytes: number;
  rows: number;
  /** Rows rejected. v7 keeps it; no screen shows it. */
  rej?: number;
  why: string;
  /** Exploration 10: for a CSV upload, whether it created the table, added rows or replaced them. */
  mode?: 'created' | 'added' | 'replaced';
};

/** Tables, statement, plan shape. */
const QT: [string, string, QueryPlan][] = [
  ['orders', 'SELECT region, SUM(amount) FROM orders WHERE order_date >= … GROUP BY region', 'agg'],
  ['orders', 'SELECT * FROM orders WHERE region = … AND order_date >= …', 'filter'],
  ['tickets', 'SELECT priority, COUNT(*) FROM tickets WHERE opened_at >= … GROUP BY priority', 'agg'],
  ['tickets', 'SELECT ticket_id, priority, status FROM tickets WHERE opened_at >= … AND customer_id = …', 'filter'],
  ['customers,orders', 'SELECT c.segment, COUNT(*) FROM customers c JOIN orders o ON … GROUP BY c.segment', 'join'],
  ['opportunity', 'SELECT stage, SUM(amount) FROM opportunity GROUP BY stage', 'agg'],
  ['account', 'SELECT name, industry, country FROM account WHERE id = …', 'filter'],
  ['app_events', 'SELECT event_name, COUNT(*) FROM app_events WHERE event_time >= … GROUP BY event_name', 'agg'],
  ['web_sessions', 'SELECT source, COUNT(*), SUM(converted) FROM web_sessions WHERE started_at >= … GROUP BY source', 'agg'],
  ['charges', 'SELECT currency, SUM(amount) FROM charges WHERE created_at >= … GROUP BY currency', 'agg'],
  ['dim_customers', 'SELECT segment, AVG(lifetime_value) FROM dim_customers WHERE is_active GROUP BY segment', 'agg'],
  ['campaigns', 'SELECT channel, SUM(budget) FROM campaigns GROUP BY channel', 'agg'],
];

export const seedQueries = (): Query[] => {
  const r = rng(7);
  let n = 0;
  const hex = (k: number) => {
    let s = '';
    for (let i = 0; i < k; i++) s += Math.floor(r() * 16).toString(16);
    return s;
  };
  const q = (
    age: number,
    status: QueryStatus,
    user: string,
    sql: string,
    tables: string[],
    ms: number,
    scanB: number,
    scanRows: number,
    ret: number,
    mem: number,
    plan: QueryPlan,
    why?: string,
  ): Query => ({ id: ++n, qid: `${hex(16)}-${hex(16)}`, age, status, user, sql, tables, ms, scanB, scanRows, ret, mem, plan, why: why || '' });
  const J = 'SELECT c.segment, COUNT(*) FROM customers c JOIN orders o ON … GROUP BY c.segment';
  const out: Query[] = [
    q(49, 'Completed', 'Sara Lee', 'SELECT ticket_id, priority, status FROM tickets WHERE opened_at >= … AND customer_id = 88412', ['tickets'], 180, 410e6, 2.4e6, 12, 86e6, 'filter'),
    q(63, 'Completed', 'Priya Nair', QT[0][1], ['orders'], 240, 1.2e9, 7.1e6, 4, 212e6, 'agg'),
    q(95, 'Completed', 'Arjun Mehta', J, ['customers', 'orders'], 920, 6.8e9, 412.8e6, 3, 1.4e9, 'join'),
    q(101, 'Failed', 'Arjun Mehta', J, ['customers', 'orders'], 2, 0, 0, 0, 0, '', 'Refused at the rate limit (10 queries a second)'),
    q(118, 'Completed', 'Priya Nair', QT[1][1], ['orders'], 12, 2e6, 9600, 38, 4.1e6, 'filter'),
    q(134, 'Running', 'Arjun Mehta', 'SELECT user_id, COUNT(*) FROM app_events WHERE event_time >= … GROUP BY user_id', ['app_events'], 134000, 38.2e9, 1.1e9, 0, 2.6e9, ''),
    q(172, 'Completed', 'Sara Lee', QT[5][1], ['opportunity'], 310, 220e6, 2.1e6, 6, 48e6, 'agg'),
    q(240, 'Completed', 'Arjun Mehta', QT[7][1], ['app_events'], 48200, 96.4e9, 2.8e9, 212, 5.1e9, 'agg'),
    q(480, 'Failed', 'Sara Lee', 'SELECT … FROM tickets t JOIN charges c ON t.customer_id = c.customer_id', ['tickets', 'charges'], 60, 0, 0, 0, 0, '', 'No permission to read charges'),
  ];
  const users = ['Arjun Mehta', 'Sara Lee', 'Priya Nair', 'Dev Patel'];
  let age = 600;
  for (let i = 0; i < 86; i++) {
    age += i < 30 ? 20 + r() * 340 : i < 55 ? 300 + r() * 2400 : 3600 * (1 + r() * 7);
    const t = QT[Math.floor(r() * QT.length)];
    const tabs = t[0].split(',');
    const plan = t[2];
    const big = /app_events|web_sessions/.test(t[0]);
    const user = users[Math.floor(r() * users.length)];
    if (r() < 0.06) {
      const f = Math.floor(r() * (big ? 3 : 2));
      out.push(
        f === 0
          ? q(age, 'Failed', user, t[1], tabs, 2, 0, 0, 0, 0, '', 'Refused at the rate limit (10 queries a second)')
          : f === 1
            ? q(age, 'Failed', user, t[1], tabs, 40 + r() * 60, 0, 0, 0, 0, '', `No permission to read ${tabs[tabs.length - 1]}`)
            : q(age, 'Failed', user, t[1], tabs, 300000, (180 + r() * 60) * 1e9, 5.2e9, 0, 7.9e9, '', 'Stopped at the 300 s time limit'),
      );
      continue;
    }
    const slow = (big && r() < 0.3) || (plan === 'join' && r() < 0.2);
    let ms: number;
    let scanB: number;
    if (slow) {
      ms = 11000 + r() * 84000;
      scanB = (20 + r() * 190) * 1e9;
    } else if (plan === 'filter') {
      ms = 5 + r() * 190;
      scanB = (0.5 + r() * 40) * 1e6;
    } else if (plan === 'agg') {
      ms = 110 + r() * 800;
      scanB = (0.2 + r() * 2.8) * 1e9 * (big ? 3 : 1);
    } else {
      ms = 600 + r() * 3400;
      scanB = (4 + r() * 5) * 1e9;
    }
    // Argument order matters: each r() call below runs in the order v7 runs it.
    out.push(q(age, 'Completed', user, t[1], tabs, ms, scanB, scanB / (big ? 40 : 150), plan === 'filter' ? 1 + Math.floor(r() * 60) : 3 + Math.floor(r() * 10), Math.min(scanB * 0.17, 7.5e9), plan));
  }
  return out.sort((a, b) => a.age - b.age);
};

/* Loads arrive through the load API, not as queries, so they have their own list. */
/** Bytes per row, by table. */
const BPR: Record<string, number> = { orders: 68, tickets: 163, app_events: 34.5, web_sessions: 53, customers: 340, charges: 214, opportunity: 2285, account: 2968, dim_customers: 117, campaigns: 8064 };

export const seedLoads = (small = false): Load[] => {
  let n = 0;
  const l = (age: number, status: LoadStatus, user: string, table: string, ms: number, bytes: number, why?: string): Load => ({
    id: ++n,
    age,
    status,
    user,
    table,
    ms,
    bytes: small ? Math.round(bytes * loadScale(table).bytes) : bytes,
    rows: status === 'Failed' ? 0 : Math.round((bytes / BPR[table]) * (small ? loadScale(table).rows : 1)),
    rej: /does not fit/.test(why || '') ? 1 : 0,
    why: why || '',
  });
  const out: Load[] = [
    l(240, 'Completed', 'airflow-events', 'app_events', 42000, 1.1e9),
    l(2040, 'Completed', 'airflow-events', 'app_events', 40000, 1.0e9),
    l(16980, 'Completed', 'crm-sync', 'tickets', 372000, 30.7e9),
    l(16975, 'Completed', 'crm-sync', 'opportunity', 58000, 4.8e9),
    l(16970, 'Completed', 'crm-sync', 'account', 31000, 1.9e9),
    l(18780, 'Completed', 'dbt-cloud', 'dim_customers', 125000, 1.1e9),
    l(27780, 'Completed', 'web-sync', 'web_sessions', 1450000, 96.2e9),
    // The last full load of orders is the table as it stands, so its rows match the table's.
    l(31140, 'Completed', 'shopify-sync', 'orders', 54000, 412.8e6 * BPR.orders),
    l(31380, 'Failed', 'shopify-sync', 'orders', 600000, 18.0e9, 'Timed out after 600 s. 18.0 GB of a 28.1 GB file received. Nothing was written.'),
    l(31375, 'Completed', 'shopify-sync', 'customers', 40000, 3.2e9),
    // Round 4 sample: last night, a load that wrote most rows and rejected some.
    { ...l(30120, 'Partly loaded', 'crm-sync', 'charges', 21000, 0.25e6, "Loaded 1,180 rows. Rejected 37: column amount, value 'N/A' is not a number."), rows: 1180, rej: 37, bytes: 1180 * BPR.charges },
    { ...l(58982, 'Completed', 'Priya Nair', 'campaigns', 2100, 100e6), mode: 'created' },
    l(91740, 'Completed', 'crm-sync', 'charges', 160000, 12.6e9),
    l(103380, 'Failed', 'crm-sync', 'tickets', 310000, 30.6e9, "Row 1,204: value 'n/a' does not fit resolution_hours. Nothing was written."),
    l(117780, 'Completed', 'shopify-sync', 'orders', 53000, 28.0e9),
  ];
  for (let d = 2; d <= 6; d++) {
    const o = d * 86400;
    out.push(
      l(2040 + o, 'Completed', 'airflow-events', 'app_events', 41000, 1.0e9),
      l(16980 + o, 'Completed', 'crm-sync', 'tickets', 365000, 30.5e9),
      l(27780 + o, 'Completed', 'web-sync', 'web_sessions', 1440000, 95.8e9),
      l(31140 + o, 'Completed', 'shopify-sync', 'orders', 54000, 27.9e9),
    );
  }
  // Smaller tables: the failure reason's sizes follow the scaled file.
  if (small)
    out.forEach((x) => {
      x.why = x.why.replace(/([\d.]+) GB of a ([\d.]+) GB file/, (_m, a: string, b: string) => {
        const f = loadScale(x.table).bytes;
        const fmt = (gb: number) => (gb * f >= 1 ? `${(gb * f).toFixed(1)} GB` : `${Math.round(gb * f * 1000)} MB`);
        return `${fmt(parseFloat(a))} of a ${fmt(parseFloat(b))} file`;
      });
    });
  return out.sort((a, b) => a.age - b.age);
};

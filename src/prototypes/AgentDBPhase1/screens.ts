// Every screen and state of AgentDB Phase 1, for the control panel. The numbers follow the PM's
// dev walkthrough (26 screens). `open` takes the prototype there.
import type { Store } from './store';
import { hasFixes, hasReview, hasRound2, hasSystem, LATEST } from './explorations';
import { newTable } from './data/tables';
import { ICE_CAT, ICE_EX } from './data/connections';
import { ME } from './lib/format';

/** The two page states exist in the explorations only. From Phase 1 they open in the latest one. */
const toExploration = (s: Store) => {
  if (!hasReview(s.exploration)) s.setExploration(LATEST);
};

export type Jump = { n?: number; label: string; hint?: string; open: (s: Store) => void };
export type JumpGroup = { title: string; items: Jump[] };

const first = <T,>(list: T[], test: (x: T) => boolean): T | undefined => list.find(test);

/** The first Iceberg connection, whatever shape the connection data has. */
const icebergConn = (s: Store) => first(s.conns, (c) => /iceberg/i.test(JSON.stringify(c)));

const openQuery = (s: Store, status: string) => {
  const q = first(s.queries, (x) => x.status === status);
  s.go({ kind: 'agentdb', tab: 'queries' });
  if (q) s.setDialog({ kind: 'query', id: q.id });
  else s.say(`No ${status.toLowerCase()} query in the sample data`);
};

/**
 * Clicks through a flow by the text on its controls, one after another, as a person would.
 * Only the prototype controls and deep links use it, to land on a step that sits inside a flow.
 */
const clickThrough = (labels: string[], gap = 1300): void => {
  labels.reduce(
    (p, label) =>
      p.then(
        () =>
          new Promise<void>((done) =>
            setTimeout(() => {
              const all = Array.from(document.querySelectorAll<HTMLElement>('button, a, label, span, div'));
              // The innermost element whose text is exactly the label.
              all.filter((e) => e.textContent?.trim() === label).pop()?.click();
              done();
            }, gap),
          ),
      ),
    Promise.resolve(),
  );
};

export const SCREENS: JumpGroup[] = [
  {
    title: 'AgentDB page',
    items: [
      { n: 1, label: 'Where AgentDB lives', open: (s) => s.go({ kind: 'agentdb', tab: 'tables' }) },
      { n: 2, label: 'Tables list', open: (s) => s.go({ kind: 'agentdb', tab: 'tables' }) },
    ],
  },
  {
    title: 'Table DDL',
    items: [
      { n: 3, label: 'Create a table', open: (s) => { s.go({ kind: 'agentdb', tab: 'tables' }); s.setDialog({ kind: 'ddl' }); } },
      { n: 4, label: 'A change that is not allowed', hint: 'Dropping orders, which 12 models use', open: (s) => { s.go({ kind: 'agentdb', tab: 'tables' }); s.setDialog({ kind: 'ddl', preset: 'DROP TABLE orders', table: 'orders', start: 'drop' }); } },
    ],
  },
  {
    title: 'Load data and MCP',
    items: [
      { n: 5, label: 'Load data', open: (s) => { s.go({ kind: 'agentdb', tab: 'tables' }); s.setDialog({ kind: 'load', table: 'orders' }); } },
      { n: 6, label: 'Use via MCP', open: (s) => { s.go({ kind: 'agentdb', tab: 'tables' }); s.setDialog({ kind: 'mcp' }); } },
    ],
  },
  {
    title: 'Load CSV',
    items: [
      { n: 7, label: 'Add a file', open: (s) => s.go({ kind: 'csv' }) },
      { n: 8, label: 'Review and upload', hint: 'With the sample file', open: (s) => { s.go({ kind: 'csv', sample: true }); clickThrough(['Next']); } },
      { n: 9, label: 'Success', hint: 'Uploads the sample file', open: (s) => { s.go({ kind: 'csv', sample: true }); clickThrough(['Next', 'Next']); } },
    ],
  },
  {
    title: 'Table page',
    items: [
      { n: 10, label: 'Table page in Data workspace', open: (s) => s.go({ kind: 'table', id: 'orders', tab: 'columns' }) },
      { n: 11, label: 'AgentDB properties', open: (s) => s.go({ kind: 'table', id: 'account', tab: 'agentdb' }) },
      {
        n: 12,
        label: 'Semantic search: building',
        hint: 'campaigns, with name building',
        open: (s) => {
          s.setTables((ts) => ts.map((t) => (t.id === 'campaigns' ? { ...t, cols: t.cols.map((c) => (c.name === 'name' ? { ...c, semantic: 'building' as const } : c)) } : t)));
          s.go({ kind: 'table', id: 'campaigns', tab: 'agentdb' });
        },
      },
      { n: 13, label: 'Semantic search: table too big', hint: 'app_events, 6.2B rows', open: (s) => s.go({ kind: 'table', id: 'app_events', tab: 'agentdb' }) },
    ],
  },
  {
    title: 'Iceberg',
    items: [
      { n: 14, label: 'Connections', open: (s) => s.go({ kind: 'connections' }) },
      { n: 15, label: 'Create connection: Iceberg tile', open: (s) => s.go({ kind: 'connectionWizard' }) },
      { n: 16, label: 'Create connection: configure', open: (s) => { s.go({ kind: 'connectionWizard' }); clickThrough(['Iceberg', 'Next']); } },
      { n: 17, label: 'Create connection: select tables', open: (s) => { s.go({ kind: 'connectionWizard' }); clickThrough(['Iceberg', 'Next', 'Next']); } },
      {
        n: 18,
        label: 'An Iceberg connection',
        hint: 'Creates one first if there is none',
        open: (s) => {
          const c = icebergConn(s);
          if (c) s.go({ kind: 'connection', id: c.id });
          else {
            // None yet: create one, picking the sales namespace.
            s.go({ kind: 'connectionWizard' });
            clickThrough(['Iceberg', 'Next', 'Next', 'sales', 'Create connection', 'Confirm']);
          }
        },
      },
    ],
  },
  {
    title: 'Queries',
    items: [
      { n: 19, label: 'Queries list', open: (s) => s.go({ kind: 'agentdb', tab: 'queries' }) },
      { n: 20, label: 'Cancel a running query', hint: 'Stop, on the running row', open: (s) => s.go({ kind: 'agentdb', tab: 'queries' }) },
      { n: 21, label: 'Query view: completed', open: (s) => openQuery(s, 'Completed') },
      { n: 22, label: 'Query view: failed', open: (s) => openQuery(s, 'Failed') },
      { n: 23, label: 'Query view: running', open: (s) => openQuery(s, 'Running') },
      { n: 24, label: 'Query profile threshold', open: (s) => { s.go({ kind: 'agentdb', tab: 'queries' }); if (hasRound2(s.exploration)) s.say('The threshold is fixed at 10 seconds.'); else s.setDialog({ kind: 'threshold' }); } },
      {
        n: 25,
        label: 'Query profile',
        open: (s) => {
          const q = first(s.queries, (x) => x.status === 'Completed' && x.ms >= s.profMin * 1000);
          if (q && hasRound2(s.exploration)) { s.go({ kind: 'agentdb', tab: 'queries' }); s.setDialog({ kind: 'profile', id: q.id }); }
          else if (q) s.go({ kind: 'profile', queryId: q.id });
          else { s.go({ kind: 'agentdb', tab: 'queries' }); s.say('No query is over the threshold'); }
        },
      },
    ],
  },
  {
    title: 'Loads',
    items: [{ n: 26, label: 'Loads', open: (s) => s.go({ kind: 'agentdb', tab: 'loads' }) }],
  },
];

/** States that are not a numbered screen in the walkthrough, but exist in the design. */
/** AgentDB properties by type exist from Exploration 5 on. From an earlier one they open in the latest. */
const toSystem = (s: Store) => {
  if (!hasSystem(s.exploration)) s.setExploration(LATEST);
};

/**
 * An Iceberg table to open: the first one there is, or price_book from the sample catalog, with an
 * Iceberg connection made for it, as if the person had connected it.
 */
const icebergTable = (s: Store): string => {
  const have = first(s.tables, (t) => !!t.iceberg);
  if (have) return have.id;
  const connId = Math.max(0, ...s.conns.map((c) => c.id)) + 1;
  const name = 'iceberg_lake';
  s.setConns((prev) => [{ id: connId, type: 'Iceberg', name, desc: '', csv: 'Disabled', policy: 'Default', age: 0, author: ME, cat: ICE_EX }, ...prev]);
  const cols = ICE_CAT[0][1].find((t) => t[0] === 'price_book')![1];
  const at = '12/17/2026, 10:12:40 AM';
  s.setTables((prev) =>
    prev.concat(
      newTable({
        id: 'price_book',
        source: 'Iceberg',
        made: 'iceberg',
        rows: '',
        size: '',
        created: at,
        modified: at,
        loaded: 'Queried in place',
        iceberg: { connId, table: 'sales.price_book' },
        cols: cols.map((c) => ({ name: c[0], type: c[1], notNull: false, semantic: '' as const })),
        tail: `-- Iceberg table, queried in place\n-- connection: ${name}\n-- table: sales.price_book`,
      }),
    ),
  );
  return 'price_book';
};

export const STATES: JumpGroup[] = [
  {
    title: 'AgentDB properties, by type',
    items: [
      { label: 'Table DDL', hint: 'orders', open: (s) => { toSystem(s); s.go({ kind: 'table', id: 'orders', tab: 'agentdb' }); } },
      { label: 'CSV upload', hint: 'campaigns', open: (s) => { toSystem(s); s.go({ kind: 'table', id: 'campaigns', tab: 'agentdb' }); } },
      { label: 'Iceberg', hint: 'price_book', open: (s) => { toSystem(s); s.go({ kind: 'table', id: icebergTable(s), tab: 'agentdb' }); } },
    ],
  },
  {
    title: 'AgentDB page',
    items: [
      {
        label: 'Not turned on for the org',
        hint: 'No actions or tabs until an administrator turns it on',
        open: (s) => { toExploration(s); s.setEnabled(false); s.go({ kind: 'agentdb', tab: 'tables' }); },
      },
      {
        label: 'Turned on, no tables yet',
        hint: 'Empties the sample tables',
        open: (s) => {
          toExploration(s);
          s.setEnabled(true);
          s.setTables([]);
          // Exploration 2: a page with no tables has no queries or loads either.
          if (s.exploration !== 'x1') { s.setQueries([]); s.setLoads([]); } s.go({ kind: 'agentdb', tab: 'tables' }); },
      },
      {
        label: 'Active, with tables',
        hint: 'Back to the page with the sample data',
        open: (s) => { s.reset(); },
      },
    ],
  },
  {
    title: 'Tables',
    items: [
      {
        label: 'Alter a table',
        hint: 'orders, from Alter table on its AgentDB properties',
        open: (s) => {
          if (hasSystem(s.exploration)) {
            s.go({ kind: 'table', id: 'orders', tab: 'agentdb' });
            s.setDialog({ kind: 'ddl', table: 'orders', start: 'alter' });
          } else if (hasFixes(s.exploration)) {
            s.go({ kind: 'agentdb', tab: 'tables' });
            s.setDialog({ kind: 'ddl', table: 'orders', start: 'col' });
          } else {
            s.go({ kind: 'table', id: 'orders', tab: 'agentdb' });
            s.setDialog({ kind: 'ddl', preset: 'ALTER TABLE orders ADD COLUMN ' });
          }
        },
      },
      { label: 'Empty a table', hint: 'charges', open: (s) => { s.go({ kind: 'table', id: 'charges', tab: 'agentdb' }); s.setDialog({ kind: 'empty', table: 'charges' }); } },
      { label: 'The SQL editor refuses a CSV table', hint: 'ALTER on campaigns', open: (s) => { s.go({ kind: 'agentdb', tab: 'tables' }); s.setDialog({ kind: 'ddl', preset: 'ALTER TABLE campaigns ADD COLUMN notes VARCHAR(255)' }); } },
      { label: 'A new table, not loaded yet', hint: 'Create a table, then open it from the list', open: (s) => { s.go({ kind: 'agentdb', tab: 'tables' }); s.setDialog({ kind: 'ddl' }); } },
      { label: 'A change that is allowed on a table with models', hint: 'Adding a column to orders', open: (s) => { s.go({ kind: 'agentdb', tab: 'tables' }); s.setDialog({ kind: 'ddl', preset: 'ALTER TABLE orders ADD COLUMN discount DOUBLE' }); } },
    ],
  },
  {
    title: 'CSV tables',
    items: [
      { label: 'Load data: Append or Override', hint: 'campaigns, with the sample file', open: (s) => s.go({ kind: 'csv', into: 'campaigns', sample: true }) },
      { label: 'Load data: review with column differences', hint: 'campaigns; the sample file has other columns', open: (s) => { s.go({ kind: 'csv', into: 'campaigns', sample: true }); clickThrough(['Next']); } },
      { label: 'Delete a CSV table', hint: 'campaigns', open: (s) => { s.go({ kind: 'table', id: 'campaigns', tab: 'agentdb' }); s.setDialog({ kind: 'deleteTable', table: 'campaigns' }); } },
      { label: 'Delete blocked by a model', hint: 'marketing_campaign_attribution…', open: (s) => { s.go({ kind: 'table', id: 'marketing_campaign_attribution_q4_2026_final_export', tab: 'agentdb' }); s.setDialog({ kind: 'deleteTable', table: 'marketing_campaign_attribution_q4_2026_final_export' }); } },
    ],
  },
  {
    title: 'Semantic search',
    items: [
      { label: 'On for one column', hint: 'account, name', open: (s) => s.go({ kind: 'table', id: 'account', tab: 'agentdb' }) },
      { label: 'Nothing on yet', hint: 'campaigns', open: (s) => { s.reset(); s.go({ kind: 'table', id: 'campaigns', tab: 'agentdb' }); } },
    ],
  },
  {
    title: 'Loads',
    items: [
      { label: 'Loads for one table', hint: 'orders', open: (s) => s.go({ kind: 'agentdb', tab: 'loads', loadsTable: 'orders' }) },
      { label: 'A failed load', hint: 'orders', open: (s) => { s.go({ kind: 'agentdb', tab: 'loads' }); const l = s.loads.find((x) => x.status === 'Failed'); if (l) s.setDialog({ kind: 'loadDetails', id: l.id }); } },
      { label: 'A partly loaded load', hint: 'charges, 37 rows rejected', open: (s) => { s.go({ kind: 'agentdb', tab: 'loads' }); const l = s.loads.find((x) => x.status === 'Partly loaded'); if (l) s.setDialog({ kind: 'loadDetails', id: l.id }); } },
    ],
  },
  {
    title: 'Table page tabs',
    items: [
      { label: 'Joins', open: (s) => s.go({ kind: 'table', id: 'orders', tab: 'joins' }) },
      { label: 'Data samples', open: (s) => s.go({ kind: 'table', id: 'orders', tab: 'samples' }) },
      { label: 'Dependents', hint: 'orders, used by 12 models', open: (s) => s.go({ kind: 'table', id: 'orders', tab: 'dependents' }) },
    ],
  },
];

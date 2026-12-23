import { useCallback, useMemo, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { madeOf, newTable, seedTables, UNIFIED_ICEBERG_CONN, type AgentTable } from './data/tables';
import { ICE_EX } from './data/connections';
import { seedQueries, seedLoads, type Query, type Load } from './data/queries';
import { seedConns, type Conn } from './data/connections';
import { hasFixes, hasSystem, hasUnified, LATEST } from './explorations';

/** 'cached' is Exploration 7's Storage page only. */
export type AgentDBTab = 'tables' | 'queries' | 'loads' | 'cached';
/** Tabs of the Data workspace table page. `agentdb` is the one AgentDB adds. */
export type TableTab = 'columns' | 'joins' | 'samples' | 'dependents' | 'agentdb';

/** Which page is showing. One at a time. */
export type View =
  | { kind: 'agentdb'; tab: AgentDBTab; /** Loads filtered to one table (from "Last data load"). */ loadsTable?: string; /** Exploration 7: the Storage page's own Tables tab, asked for by name. Other ways to the AgentDB tables list land on Data objects. */ stay?: boolean }
  /** Exploration 7: Data objects, Tables. */
  | { kind: 'objects' }
  | { kind: 'table'; id: string; tab: TableTab }
  | { kind: 'profile'; queryId: number }
  | { kind: 'connections' }
  | { kind: 'connection'; id: number }
  | {
      kind: 'connectionWizard';
      /** Set when adding tables to an existing connection. */
      connId?: number;
      /** Exploration 2: opened from AgentDB's Connect Iceberg. Iceberg is picked already and Cancel goes back to AgentDB. Exploration 3 opens on the Iceberg form and ends in AgentDB. */
      from?: 'agentdb';
    }
  | { kind: 'csv'; into?: string; /** Prototype controls only: start with the sample file picked. */ sample?: boolean }
  /** Exploration 9: a table opened from Storage, as data (loads, actions, DDL), not as the logical table. */
  | { kind: 'storageTable'; id: string }
  | { kind: 'other'; nav: string }
  /** Round 4 test start (?start=home): a neutral ThoughtSpot home in Insights, nothing from the Data workspace. */
  | { kind: 'home' };

/**
 * The three states of the AgentDB page. Only the explorations design 'disabled' and 'empty';
 * Phase 1 shows the same page in all three.
 */
export type AgentDBState = 'disabled' | 'empty' | 'active';

/**
 * How the Table DDL dialog offers a statement to start from. 'links' is the PM's design (four text
 * links under the box): Phase 1 and Exploration 1 show it. 'd' starts from the table (the dialog only
 * creates; a table's own menu opens it for that table): Exploration 2 shows it. Options A, B and C
 * were built for comparison and rejected on 16 Dec; they are removed. See ddlOptionOf in explorations.ts.
 */
export type DdlOption = 'links' | 'd';

/** Which dialog is open over the page. One at a time. */
export type Dialog =
  | null
  | {
      kind: 'ddl';
      /** Statement to start with, e.g. "ALTER TABLE orders ADD COLUMN ". */
      preset?: string;
      /** The table the dialog was opened from, and what for. Only Exploration 2 (start from the table) reads these. */
      table?: string;
      /** 'alter' (Exploration 3) opens ALTER TABLE with the table named and the change left to write. */
      start?: 'col' | 'idx' | 'drop' | 'alter';
    }
  | { kind: 'load'; table: string; /** Opened straight after CREATE TABLE (exploration only): the dialog says so. */ created?: boolean }
  | { kind: 'mcp' }
  | { kind: 'query'; id: number }
  /** Exploration 3: the Query profile, over the list. Its Back returns to the query view. */
  | { kind: 'profile'; id: number }
  | { kind: 'threshold' }
  /** Exploration 2: a table's DDL, read only, opened from its menu. */
  | { kind: 'viewDdl'; table: string }
  /** Exploration 2: one load, with its reason if it failed. */
  | { kind: 'loadDetails'; id: number }
  /** Exploration 2: the question before a running query is stopped. `back` returns to the query view after. */
  | { kind: 'stopQuery'; id: number; back?: boolean }
  /** Exploration 7: empty a pipeline table, keeping the table and every model on it. */
  | { kind: 'empty'; table: string }
  | { kind: 'deleteTable'; table: string }
  /** Exploration 7: load a CSV into a table that came from a CSV, adding rows or replacing them. */
  | { kind: 'csvInto'; table: string };

/** A message at the foot of the window. `type` and `action` show in Exploration 2 only. */
export type ToastType = 'success' | 'info' | 'warning' | 'error';
export type SayOptions = { type?: ToastType; action?: { label: string; run: () => void } };
export type ToastState = { id: number; message: string } & SayOptions;

/** Exploration 2: the table to scroll to and mark in the Tables list, after it was added or changed. */
export type Flash = { id: string; kind: 'new' | 'changed'; /** Exploration 3: every table added together (an Iceberg connection adds several). `id` is the one to scroll to. */ ids?: string[]; /** Exploration 5: a column just added, marked where the columns show. */ col?: string };

export type Store = {
  tables: AgentTable[];
  setTables: Dispatch<SetStateAction<AgentTable[]>>;
  queries: Query[];
  setQueries: Dispatch<SetStateAction<Query[]>>;
  loads: Load[];
  setLoads: Dispatch<SetStateAction<Load[]>>;
  conns: Conn[];
  setConns: Dispatch<SetStateAction<Conn[]>>;
  /** Query profile threshold, in seconds. Never under 10. */
  profMin: number;
  setProfMin: (n: number) => void;
  view: View;
  go: (v: View) => void;
  dialog: Dialog;
  setDialog: (d: Dialog) => void;
  /** Shows a toast. */
  say: (message: string, options?: SayOptions) => void;
  toast: ToastState | null;
  /** Clears the toast. With an id, only if that toast is still the one showing. */
  clearToast: (id?: number) => void;
  /** Exploration 2: marks a table in the Tables list. The list scrolls to it and clears the mark. */
  flash: Flash | null;
  setFlash: (f: Flash | null) => void;
  /** Looks a table up by name. */
  table: (id: string) => AgentTable | undefined;
  /** Which UI exploration is showing. 'phase1' is the PM's design; others are added over time. */
  exploration: string;
  setExploration: (id: string) => void;
  /** Whether AgentDB is turned on for the org. Off gives the page's 'disabled' state. */
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  /** 'disabled' when AgentDB is off for the org, 'empty' when there is no table yet, else 'active'. */
  pageState: AgentDBState;
  /** Puts all sample data back as it started. */
  reset: () => void;
};

const byName = (a: AgentTable, b: AgentTable) => (a.id < b.id ? -1 : 1);

// Prototype only: ?state=disabled or ?state=empty opens the AgentDB page in that state
// (in the exploration, unless ?exploration or ?screen says otherwise). Used for screenshots.
const urlState = (): string | null => new URLSearchParams(window.location.search).get('state');

// Exploration 3 (the default) shows unless ?exploration=x2, x1 or phase1 asks for another.
/**
 * The build for engineering (/playground/AgentDBBuild, 23 Dec) locks the prototype to one exploration:
 * no picker, no ?exploration. Set by the component on every render, so the full prototype is never locked.
 */
let LOCK: string | null = null;
export const setLock = (id: string | null): void => {
  LOCK = id;
};
export const isLocked = (): boolean => LOCK !== null;
const urlExploration = (): string => LOCK ?? new URLSearchParams(window.location.search).get('exploration') ?? LATEST;

// Exploration 2: a page with no tables has no queries or loads either (blind test, round 1, task 12).
const startsEmpty = (): boolean => urlState() === 'empty' && hasFixes(urlExploration());

let toastId = 0;

/** The sample tables for an exploration: Exploration 5 on are smaller, Exploration 7 adds pointers. */
// Designer's feedback, 23 Dec: outside Phase 1 a stored table's source is its type, Table DDL or CSV, never a warehouse name.
const seedFor = (exploration: string): AgentTable[] => {
  const base = seedTables(hasSystem(exploration), hasUnified(exploration)).map((t) =>
    exploration === 'phase1' || t.iceberg || t.warehouse ? t : { ...t, source: madeOf(t) === 'csv' ? 'CSV' : 'Table DDL' },
  );
  if (exploration === 'phase1') return base;
  // Designer's feedback, 23 Dec: every exploration shows Iceberg tables, and two long names that truncate.
  const iceberg = hasUnified(exploration) ? [] : seedTables(true, true).filter((t) => t.iceberg);
  const at = '12/08/2026, 4:12:09 PM';
  const col = (name: string, type: string) => ({ name, type, notNull: false, semantic: '' as const });
  const long = [
    newTable({ id: 'customer_lifetime_value_by_acquisition_channel_and_region_monthly', author: 'Arjun Mehta', source: 'Table DDL', made: 'ddl', rows: '18.4K', gb: 0.004, size: '4.1 MB', created: at, modified: at, loaded: at, cols: [col('month', 'DATE'), col('channel', 'VARCHAR(80)'), col('region', 'VARCHAR(80)'), col('ltv', 'DOUBLE')], tail: 'DUPLICATE KEY (month)\nDISTRIBUTED BY HASH (month) BUCKETS AUTO' }),
    newTable({ id: 'marketing_campaign_attribution_q4_2026_final_export', author: 'Priya Nair', source: 'CSV', made: 'csv', deps: ['Q4 marketing attribution'], rows: '2.3K', gb: 0.0005, size: '512 KB', created: at, modified: at, loaded: at, cols: [col('campaign_id', 'VARCHAR(255)'), col('touchpoint', 'VARCHAR(255)'), col('revenue', 'DOUBLE')], tail: 'DUPLICATE KEY (campaign_id)\nDISTRIBUTED BY HASH (campaign_id) BUCKETS AUTO' }),
  ];
  return [...base, ...iceberg, ...long];
};
/** Which set of sample tables an exploration uses. Moving to another set puts its tables in place. */
const seedKey = (exploration: string): string => (hasUnified(exploration) ? 'unified' : hasSystem(exploration) ? 'small' : 'base');
/** Exploration 7 starts with an Iceberg connection, for its sample Iceberg table. */
const connsFor = (exploration: string): Conn[] =>
  exploration !== 'phase1'
    ? seedConns().concat({ id: UNIFIED_ICEBERG_CONN, type: 'Iceberg', name: 'iceberg_lake', desc: '', csv: 'Disabled', policy: 'Default', age: 3 * 86400, author: 'Arjun Mehta', cat: ICE_EX })
    : seedConns();
/** Where an exploration opens: Data objects in Exploration 7, the AgentDB page before it. */
const homeOf = (exploration: string): View => (hasUnified(exploration) ? { kind: 'objects' } : { kind: 'agentdb', tab: 'tables' });

export function useStore(): Store {
  const [tables, setTablesRaw] = useState<AgentTable[]>(() => (urlState() === 'empty' ? [] : seedFor(urlExploration())));
  const [enabled, setEnabled] = useState(() => urlState() !== 'disabled');
  const [queries, setQueries] = useState<Query[]>(() => (startsEmpty() ? [] : seedQueries()));
  const [loads, setLoads] = useState<Load[]>(() => (startsEmpty() ? [] : seedLoads(hasSystem(urlExploration()))));
  const [conns, setConns] = useState<Conn[]>(() => connsFor(urlExploration()));
  const [profMin, setProfMinRaw] = useState(10);
  // ?start=connections opens on the Data workspace's Connections page in any exploration, so blind
  // testers start from the same neutral page and find the rest themselves.
  // ?start=home opens a neutral ThoughtSpot home (Insights), for testers who begin in Spotter.
  const [view, setView] = useState<View>(() => {
    const start = new URLSearchParams(window.location.search).get('start');
    return start === 'connections' ? { kind: 'connections' } : start === 'home' ? { kind: 'home' } : homeOf(urlExploration());
  });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [exploration, setExplorationRaw] = useState(urlExploration);
  // Exploration 5 on uses smaller sample tables. Moving between the two sets of explorations puts the
  // matching tables in place; moving within a set keeps what the person changed.
  const explorationRef = useRef(exploration);
  explorationRef.current = exploration;
  const setExploration = useCallback((id: string) => {
    if (LOCK) return;
    if (seedKey(explorationRef.current) !== seedKey(id)) {
      setTablesRaw((ts) => (ts.length ? seedFor(id) : ts));
      setConns(connsFor(id));
      setLoads((ls) => (ls.length ? seedLoads(hasSystem(id)) : ls));
    }
    // Exploration 7 has no AgentDB page and other explorations no Data objects: switching in or out goes home.
    if (hasUnified(explorationRef.current) !== hasUnified(id)) setView(homeOf(id));
    explorationRef.current = id;
    setExplorationRaw(id);
  }, []);

  // Tables stay sorted by name, as the product lists them.
  const setTables: Dispatch<SetStateAction<AgentTable[]>> = useCallback(
    (u) => setTablesRaw((prev) => (typeof u === 'function' ? u(prev) : u).slice().sort(byName)),
    [],
  );
  const go = useCallback((v: View) => {
    // Exploration 7: the AgentDB tables list is Data objects now. Only the Storage page asks for its own Tables tab.
    setView(hasUnified(explorationRef.current) && v.kind === 'agentdb' && v.tab === 'tables' && !v.stay ? { kind: 'objects' } : v);
    window.scrollTo(0, 0);
    document.querySelector('[data-agentdb-scroll]')?.scrollTo(0, 0);
  }, []);
  const setProfMin = useCallback((n: number) => setProfMinRaw(Math.max(10, Math.round(n))), []);
  const table = useCallback((id: string) => tables.find((t) => t.id === id), [tables]);
  const clearToast = useCallback((id?: number) => setToast((t) => (id === undefined || t?.id === id ? null : t)), []);
  const say = useCallback((message: string, options?: SayOptions) => setToast({ id: ++toastId, message, ...options }), []);
  const reset = useCallback(() => {
    setTablesRaw(seedFor(explorationRef.current));
    setQueries(seedQueries());
    setLoads(seedLoads(hasSystem(explorationRef.current)));
    setConns(connsFor(explorationRef.current));
    setProfMinRaw(10);
    setEnabled(true);
    setFlash(null);
    setDialog(null);
    setView(homeOf(explorationRef.current));
  }, []);

  const pageState: AgentDBState = !enabled ? 'disabled' : tables.length === 0 ? 'empty' : 'active';

  return useMemo(
    () => ({ enabled, setEnabled, pageState, tables, setTables, queries, setQueries, loads, setLoads, conns, setConns, profMin, setProfMin, view, go, dialog, setDialog, say, toast, clearToast, flash, setFlash, table, exploration, setExploration, reset }),
    [enabled, pageState, tables, setTables, queries, loads, conns, profMin, setProfMin, view, go, dialog, say, toast, clearToast, flash, table, exploration, reset],
  );
}

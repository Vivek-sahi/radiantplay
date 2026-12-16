import { useCallback, useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { seedTables, type AgentTable } from './data/tables';
import { seedQueries, seedLoads, type Query, type Load } from './data/queries';
import { seedConns, type Conn } from './data/connections';
import { hasFixes, LATEST } from './explorations';

export type AgentDBTab = 'tables' | 'queries' | 'loads';
/** Tabs of the Data workspace table page. `agentdb` is the one AgentDB adds. */
export type TableTab = 'columns' | 'joins' | 'samples' | 'dependents' | 'agentdb';

/** Which page is showing. One at a time. */
export type View =
  | { kind: 'agentdb'; tab: AgentDBTab; /** Loads filtered to one table (from "Last data load"). */ loadsTable?: string }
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
  | { kind: 'csv' }
  | { kind: 'other'; nav: string };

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
  | { kind: 'stopQuery'; id: number; back?: boolean };

/** A message at the foot of the window. `type` and `action` show in Exploration 2 only. */
export type ToastType = 'success' | 'info' | 'warning' | 'error';
export type SayOptions = { type?: ToastType; action?: { label: string; run: () => void } };
export type ToastState = { id: number; message: string } & SayOptions;

/** Exploration 2: the table to scroll to and mark in the Tables list, after it was added or changed. */
export type Flash = { id: string; kind: 'new' | 'changed'; /** Exploration 3: every table added together (an Iceberg connection adds several). `id` is the one to scroll to. */ ids?: string[] };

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
const urlExploration = (): string => new URLSearchParams(window.location.search).get('exploration') ?? LATEST;

// Exploration 2: a page with no tables has no queries or loads either (blind test, round 1, task 12).
const startsEmpty = (): boolean => urlState() === 'empty' && hasFixes(urlExploration());

let toastId = 0;

export function useStore(): Store {
  const [tables, setTablesRaw] = useState<AgentTable[]>(() => (urlState() === 'empty' ? [] : seedTables()));
  const [enabled, setEnabled] = useState(() => urlState() !== 'disabled');
  const [queries, setQueries] = useState<Query[]>(() => (startsEmpty() ? [] : seedQueries()));
  const [loads, setLoads] = useState<Load[]>(() => (startsEmpty() ? [] : seedLoads()));
  const [conns, setConns] = useState<Conn[]>(seedConns);
  const [profMin, setProfMinRaw] = useState(10);
  const [view, setView] = useState<View>({ kind: 'agentdb', tab: 'tables' });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [exploration, setExploration] = useState(urlExploration);

  // Tables stay sorted by name, as the product lists them.
  const setTables: Dispatch<SetStateAction<AgentTable[]>> = useCallback(
    (u) => setTablesRaw((prev) => (typeof u === 'function' ? u(prev) : u).slice().sort(byName)),
    [],
  );
  const go = useCallback((v: View) => {
    setView(v);
    window.scrollTo(0, 0);
    document.querySelector('[data-agentdb-scroll]')?.scrollTo(0, 0);
  }, []);
  const setProfMin = useCallback((n: number) => setProfMinRaw(Math.max(10, Math.round(n))), []);
  const table = useCallback((id: string) => tables.find((t) => t.id === id), [tables]);
  const clearToast = useCallback((id?: number) => setToast((t) => (id === undefined || t?.id === id ? null : t)), []);
  const say = useCallback((message: string, options?: SayOptions) => setToast({ id: ++toastId, message, ...options }), []);
  const reset = useCallback(() => {
    setTablesRaw(seedTables());
    setQueries(seedQueries());
    setLoads(seedLoads());
    setConns(seedConns());
    setProfMinRaw(10);
    setEnabled(true);
    setFlash(null);
    setDialog(null);
    setView({ kind: 'agentdb', tab: 'tables' });
  }, []);

  const pageState: AgentDBState = !enabled ? 'disabled' : tables.length === 0 ? 'empty' : 'active';

  return useMemo(
    () => ({ enabled, setEnabled, pageState, tables, setTables, queries, setQueries, loads, setLoads, conns, setConns, profMin, setProfMin, view, go, dialog, setDialog, say, toast, clearToast, flash, setFlash, table, exploration, setExploration, reset }),
    [enabled, pageState, tables, setTables, queries, loads, conns, profMin, setProfMin, view, go, dialog, say, toast, clearToast, flash, table, exploration, reset],
  );
}

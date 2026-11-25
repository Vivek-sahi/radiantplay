import React, { createContext, useContext, useMemo, useReducer, useRef } from 'react';
import { Column, ColumnTypeId, LoadCredentials, PendingChange, StoreTable } from './types';
import { generatePassword, loadProfileFor, makeCredentials, STORE_DATABASE } from './data';

export interface CreateTableInput {
  name: string;
  columns: Array<{ name: string; type: ColumnTypeId }>;
  updatesRows: boolean;
  keyNames: string[];
  splitByDate: string | null;
}

interface StoreState {
  credentials: LoadCredentials | null;
  tables: StoreTable[];
  /** Columns added after a load — they hold no data until the next load arrives. */
  emptyColumns: Record<string, string[]>;
}

// Credentials exist from day one — the store comes with load access, nothing to generate.
const initialState: StoreState = { credentials: makeCredentials(new Date().toISOString()), tables: [], emptyColumns: {} };

type Action =
  | { type: 'generateCredentials' }
  | { type: 'rotatePassword' }
  | { type: 'revokeCredentials' }
  | { type: 'createTable'; input: CreateTableInput }
  | { type: 'applyChanges'; tableId: string; changes: PendingChange[] }
  | { type: 'finishWiden'; tableId: string; columnId: string }
  | { type: 'truncateTable'; tableId: string }
  | { type: 'dropTable'; tableId: string }
  | { type: 'beginLoad'; tableId: string }
  | { type: 'simulateLoad'; tableId: string }
  | { type: 'resetDemo' };

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}_${++idCounter}`;

function reducer(state: StoreState, action: Action): StoreState {
  switch (action.type) {
    case 'generateCredentials':
      return { ...state, credentials: makeCredentials(new Date().toISOString()) };
    case 'rotatePassword':
      return state.credentials
        ? { ...state, credentials: { ...state.credentials, password: generatePassword(), createdAt: new Date().toISOString(), revoked: false } }
        : state;
    case 'revokeCredentials':
      return state.credentials ? { ...state, credentials: { ...state.credentials, revoked: true } } : state;

    case 'createTable': {
      const { input } = action;
      const columns: Column[] = input.columns.map((c) => ({
        id: nextId('col'),
        name: c.name,
        type: c.type,
        isKey: input.updatesRows && input.keyNames.includes(c.name),
      }));
      const table: StoreTable = {
        id: nextId('tbl'),
        name: input.name,
        schema: STORE_DATABASE,
        columns,
        updatesRows: input.updatesRows,
        splitByDate: input.splitByDate,
        state: 'empty',
        loading: false,
        rowCount: 0,
        sizeBytes: 0,
        lastUpdated: null,
        createdAt: new Date().toISOString(),
      };
      return { ...state, tables: [...state.tables, table] };
    }

    case 'applyChanges': {
      const tables = state.tables.map((t) => {
        if (t.id !== action.tableId) return t;
        let columns = [...t.columns];
        for (const change of action.changes) {
          if (change.kind === 'add') {
            columns = [...columns, { id: change.id, name: change.name, type: change.type, isKey: false }];
          } else if (change.kind === 'rename') {
            columns = columns.map((c) => (c.id === change.columnId ? { ...c, name: change.to } : c));
          } else {
            columns = columns.map((c) => (c.id === change.columnId ? { ...c, type: change.to, updating: true } : c));
          }
        }
        return { ...t, columns };
      });
      const added = action.changes.filter((c) => c.kind === 'add').map((c) => c.id);
      const table = state.tables.find((t) => t.id === action.tableId);
      const emptyColumns =
        added.length > 0 && table?.state === 'loaded'
          ? { ...state.emptyColumns, [action.tableId]: [...(state.emptyColumns[action.tableId] ?? []), ...added] }
          : state.emptyColumns;
      return { ...state, tables, emptyColumns };
    }

    case 'finishWiden':
      return {
        ...state,
        tables: state.tables.map((t) =>
          t.id === action.tableId
            ? { ...t, columns: t.columns.map((c) => (c.id === action.columnId ? { ...c, updating: false } : c)) }
            : t,
        ),
      };

    case 'truncateTable':
      return {
        ...state,
        tables: state.tables.map((t) =>
          t.id === action.tableId ? { ...t, state: 'empty', rowCount: 0, sizeBytes: 0, lastUpdated: new Date().toISOString() } : t,
        ),
      };

    case 'dropTable':
      return { ...state, tables: state.tables.filter((t) => t.id !== action.tableId) };

    case 'beginLoad':
      return {
        ...state,
        tables: state.tables.map((t) => (t.id === action.tableId ? { ...t, loading: true } : t)),
      };

    case 'simulateLoad': {
      const tables = state.tables.map((t) => {
        if (t.id !== action.tableId) return t;
        const profile = loadProfileFor(t);
        const alreadyLoaded = t.state === 'loaded' && t.rowCount > 0;
        return {
          ...t,
          state: 'loaded' as const,
          loading: false,
          rowCount: alreadyLoaded ? Math.round(t.rowCount * 1.06) : profile.rows,
          sizeBytes: alreadyLoaded ? Math.round(t.sizeBytes * 1.06) : profile.bytes,
          lastUpdated: new Date().toISOString(),
        };
      });
      // A fresh load fills columns that were added after the previous load.
      const emptyColumns = { ...state.emptyColumns };
      delete emptyColumns[action.tableId];
      return { ...state, tables, emptyColumns };
    }

    case 'resetDemo':
      return initialState;

    default:
      return state;
  }
}

export interface AgentDBStore extends StoreState {
  generateCredentials: () => void;
  rotatePassword: () => void;
  revokeCredentials: () => void;
  createTable: (input: CreateTableInput) => void;
  applyChanges: (tableId: string, changes: PendingChange[]) => void;
  truncateTable: (tableId: string) => void;
  dropTable: (tableId: string) => void;
  beginLoad: (tableId: string) => void;
  simulateLoad: (tableId: string) => void;
  resetDemo: () => void;
  emptyColumnIds: (tableId: string) => Set<string>;
}

const StoreContext = createContext<AgentDBStore | null>(null);

/** Widening takes a moment on big tables (PRD Req 3 step 4) — simulated here. */
const WIDEN_MS = 6000;

export function AgentDBProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const timers = useRef<number[]>([]);

  const value = useMemo<AgentDBStore>(
    () => ({
      ...state,
      generateCredentials: () => dispatch({ type: 'generateCredentials' }),
      rotatePassword: () => dispatch({ type: 'rotatePassword' }),
      revokeCredentials: () => dispatch({ type: 'revokeCredentials' }),
      createTable: (input) => dispatch({ type: 'createTable', input }),
      applyChanges: (tableId, changes) => {
        dispatch({ type: 'applyChanges', tableId, changes });
        for (const change of changes) {
          if (change.kind === 'widen') {
            const timer = window.setTimeout(() => dispatch({ type: 'finishWiden', tableId, columnId: change.columnId }), WIDEN_MS);
            timers.current.push(timer);
          }
        }
      },
      truncateTable: (tableId) => dispatch({ type: 'truncateTable', tableId }),
      dropTable: (tableId) => dispatch({ type: 'dropTable', tableId }),
      beginLoad: (tableId) => dispatch({ type: 'beginLoad', tableId }),
      simulateLoad: (tableId) => dispatch({ type: 'simulateLoad', tableId }),
      resetDemo: () => dispatch({ type: 'resetDemo' }),
      emptyColumnIds: (tableId) => new Set(state.emptyColumns[tableId] ?? []),
    }),
    [state],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAgentDB(): AgentDBStore {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useAgentDB must be used inside AgentDBProvider');
  return ctx;
}

export const newChangeId = () => nextId('chg');

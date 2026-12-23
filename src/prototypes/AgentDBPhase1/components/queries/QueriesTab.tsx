import React, { useState } from 'react';
import { Alert, Button, Illustration, Link, NoData, SearchBar, Select, Table, Typography, Vertical } from '@/components';
import type { TableColumn } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import type { Query } from '../../types';
import { ago, fmtDur, friendly, NOW, fmtSize, PAGE, RANGES, when, type Range } from '../../lib/format';
import { hasFixes, hasRound2, hasSystem, hasV2 } from '../../explorations';
import { exactAt, Hint, StatusText } from '../bits';
import shared from '../shared.module.css';
import { clampPage, ListFoot, nextSort, Pager, runningNow, sortBy, sortHead, StopIcon, TableFilter, useTick, type Sort } from './listBits';
import { hasProf } from './profile';
import styles from './queries.module.css';

type SortKey = 't' | 'ms';
const SORTS: Record<SortKey, (q: Query) => number> = { t: (q) => -q.age, ms: (q) => q.ms };

const STATUS = [
  { id: 'any', label: 'Any status' },
  { id: 'Running', label: 'Running' },
  { id: 'Failed', label: 'Failed' },
  { id: 'Stopped', label: 'Stopped' },
];
const SLOW: Record<string, number> = { any: 0, '1s': 1e3, '10s': 1e4, '1m': 6e4 };
const SLOW_OPTIONS = [
  { id: 'any', label: 'Any time taken' },
  { id: '1s', label: 'Over 1 s' },
  { id: '10s', label: 'Over 10 s' },
  { id: '1m', label: 'Over 1 min' },
];

/**
 * AgentDB > Queries. The list stays short: scanned, rows scanned and rows returned are in the query
 * view, one click on the statement. Up to Exploration 2 the Query profile rule
 * sits on top and changes only through a dialog.
 */
export const QueriesTab: React.FC<{ store: Store }> = ({ store }) => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('any');
  const [tables, setTables] = useState<string[]>([]);
  const [slow, setSlow] = useState('any');
  const [range, setRange] = useState<Range>('24h');
  const [sort, setSort] = useState<Sort<SortKey>>({ k: 't', d: -1 });
  const [pageRaw, setPage] = useState(0);
  /** The running query whose stop icon was clicked, waiting for Confirm cancel. */
  const [asking, setAsking] = useState<number | null>(null);
  const fixes = hasFixes(store.exploration);
  const r2 = hasRound2(store.exploration);
  // Exploration 3: a running query's time and data read keep counting.
  const tick = useTick(r2 && store.queries.some((q) => q.status === 'Running'));
  // Exploration 3: each column has a width, so sorting, filtering or a new status moves nothing.
  // In a narrow window the list sets a tighter width for it (shared.module.css, "Narrow lists").
  const wide = (px: number, name: string): string | undefined => (r2 ? `var(--w-${name}, ${px}px)` : undefined);

  const first = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(0);
  };

  const w = search.trim().toLowerCase();
  const minutes = RANGES.find((r) => r.id === range)!.minutes;
  const list = store.queries.filter(
    (q) =>
      (status === 'any' || q.status === status) &&
      (!tables.length || q.tables.some((x) => tables.includes(x))) &&
      q.ms >= SLOW[slow] &&
      q.age <= minutes * 60 &&
      (!w || q.sql.toLowerCase().includes(w) || q.user.toLowerCase().includes(w) || q.tables.some((x) => x.includes(w)) || q.qid.includes(w)),
  );
  const page = clampPage(pageRaw, list.length);
  const rows = sortBy(list, sort, SORTS).slice(page * PAGE, page * PAGE + PAGE);
  const onSort = (k: SortKey) => {
    setSort(nextSort(sort, k));
    setPage(0);
  };

  const cancel = (id: number) => {
    store.setQueries((prev) => prev.map((q) => (q.id === id ? { ...q, status: 'Stopped' } : q)));
    setAsking(null);
    store.say('Query stopped');
  };

  const open = (q: Query) => {
    setAsking(null);
    store.setDialog({ kind: 'query', id: q.id });
  };

  const columns: TableColumn<Query>[] = [
    // Exploration 2: the clock time ("this morning" can be checked), one line at the table's size;
    // the exact time, to the second, on hover.
    { key: 'age', label: sortHead('Time', 't', sort, onSort), width: wide(176, 'age'), render: (_v, q) => (fixes ? <Hint tip={exactAt(q.age)}>{friendly(NOW - q.age * 1000)}</Hint> : <Hint tip={when(q.age)}>{ago(q.age)}</Hint>) },
    { key: 'status', label: 'Status', width: wide(148, 'status'), render: (_v, q) => <StatusText status={q.status} title={q.why || undefined} fixes={fixes} /> },
    { key: 'user', label: 'User', width: wide(144, 'user') },
    {
      key: 'sql',
      label: 'Statement',
      render: (_v, q) => (
        <Link
          href="#"
          color="black"
          noUnderline
          title={q.sql}
          className={`${shared.mono} ${styles.stmt} ${r2 ? styles.stmtFull : fixes ? styles.stmtFit : ''}`}
          onClick={(e) => {
            e.preventDefault();
            open(q);
          }}
        >
          {q.sql}
        </Link>
      ),
    },
    {
      key: 'ms',
      label: sortHead('Time taken', 'ms', sort, onSort),
      align: 'right',
      width: wide(156, 'ms'),
      // A running query has no time taken yet. Exploration 2 shows how long it has run and how
      // much it has read, so a heavy query can be told from a light one before it is stopped.
      render: (_v, q) =>
        fixes && q.status === 'Running' ? (
          <span className={`${shared.twoLine} ${shared.twoLineEnd}`}>
            <span className={shared.num}>{fmtDur(runningNow(q, tick).ms)} so far</span>
            <Typography variant="footnote" color="gray-light" as="span" noMargin className={shared.num}>
              {fmtSize(runningNow(q, tick).scanB)} read
            </Typography>
          </span>
        ) : (
          <span className={shared.num}>{q.status === 'Running' ? '-' : fmtDur(q.ms)}</span>
        ),
    },
    {
      key: 'act',
      label: '',
      align: fixes ? 'right' : 'center',
      minWidth: '130px',
      width: wide(148, 'act'),
      render: (_v, q) => {
        // Exploration 3 (designer's ruling, 16 Dec): the same action on every row. Stop query, the
        // failure reason and the Query profile are all in the details it opens.
        if (r2) {
          return (
            <span className={styles.rowAct}>
              {hasSystem(store.exploration) ? (
                // Exploration 5: it opens a dialog, so it is a Radiant Button, not a link.
                <Button variant="tertiary" size="small" aria-label={`View details of query ${q.qid}, run by ${q.user}`} onClick={() => open(q)}>
                  View details
                </Button>
              ) : (
              <Link
                href="#"
                aria-label={`View details of query ${q.qid}, run by ${q.user}`}
                onClick={(e) => {
                  e.preventDefault();
                  open(q);
                }}
              >
                View details
              </Link>
              )}
            </span>
          );
        }
        if (fixes) {
          // Exploration 2: one action per row, by status, in a column that keeps its width. Stop has
          // a label and asks in a dialog, so the row never shifts. A failed query says where its reason is.
          return (
            <span className={styles.rowAct}>
              {q.status === 'Running' ? (
                <Button variant="secondary" size="small" aria-label={`Stop the query ${q.user} is running on ${q.tables.join(', ')}`} onClick={() => store.setDialog({ kind: 'stopQuery', id: q.id })}>
                  Stop query
                </Button>
              ) : q.status === 'Failed' ? (
                <Link
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    open(q);
                  }}
                >
                  See why
                </Link>
              ) : hasProf(q, store.profMin) ? (
                <Link
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    store.go({ kind: 'profile', queryId: q.id });
                  }}
                >
                  Query profile
                </Link>
              ) : null}
            </span>
          );
        }
        if (q.status === 'Running') {
          return asking === q.id ? (
            <Button variant="secondary" size="small" onClick={() => cancel(q.id)}>
              Confirm cancel
            </Button>
          ) : (
            <Button variant="tertiary" size="small" iconOnly icon={<StopIcon />} title="Cancel query" onClick={() => setAsking(q.id)}>
              Cancel query
            </Button>
          );
        }
        return hasProf(q, store.profMin) ? (
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              store.go({ kind: 'profile', queryId: q.id });
            }}
          >
            Query profile
          </Link>
        ) : null;
      },
    },
  ];

  // Exploration 2: with no query at all (a page with no tables), the tab says so. It does not
  // show filters over an empty list (blind test, round 1, task 12).
  if (fixes && store.queries.length === 0) {
    return (
      <div className={styles.none}>
        <NoData illustration={r2 ? <Illustration id="no-data" size="md" /> : undefined} title="No queries yet" description={hasV2(store.exploration) ? 'Queries on the tables ThoughtSpot stores show here once a table has data and someone asks a question of it.' : 'Queries on AgentDB tables show here once a table has data and someone asks a question of it.'} />
      </div>
    );
  }

  const pick = (node: React.ReactNode) => (fixes ? <span className={shared.filterSelect}>{node}</span> : node);

  return (
    <Vertical gap={spacing.D}>
      {/* Designer's ruling, 16 Dec: Exploration 3 has no setting for the Query profile time. It is
          fixed at 10 seconds, and a query's details say when it has no profile and why. */}
      {!r2 && (
      <div className={styles.rule}>
        <Alert
          status={fixes ? 'info' : 'warning'}
          variant="section"
          dismissible={false}
          message={
            fixes
              ? `A Query profile is kept for completed queries that ran longer than ${store.profMin} seconds.`
              : `Query profile shows for queries longer than ${store.profMin} seconds.`
          }
          linkText="Change"
          onLinkClick={() => store.setDialog({ kind: 'threshold' })}
        />
      </div>
      )}
      <div className={shared.filters}>
        <div className={shared.search}>
          <SearchBar size="md" placeholder="Search via column, table or user" value={search} onChange={first(setSearch)} onClear={() => first(setSearch)('')} />
        </div>
        {pick(<Select size="basic" fullWidth={fixes} options={STATUS} value={status} onChange={first(setStatus)} aria-label="Status" />)}
        <TableFilter store={store} value={tables} onChange={first(setTables)} fixes={fixes} />
        {pick(<Select size="basic" fullWidth={fixes} options={SLOW_OPTIONS} value={slow} onChange={first(setSlow)} aria-label="Time taken" />)}
        {pick(
          <Select
            size="basic"
            fullWidth={fixes}
            options={RANGES.map((r) => ({ id: r.id, label: r.label }))}
            value={range}
            onChange={(v) => first(setRange)(v as Range)}
            aria-label="Time range"
          />,
        )}
      </div>
      <div className={r2 ? `${shared.tableWrap} ${styles.list} ${shared.colsFixed} ${shared.colsQueries}` : `${shared.tableWrap} ${styles.list}`}>
        <Table
          hoverable
          rowKey="id"
          data={rows as unknown as Record<string, unknown>[]}
          columns={columns as unknown as TableColumn<Record<string, unknown>>[]}
          emptyMessage="Nothing matches these filters."
        />
      </div>
      {r2 ? <ListFoot page={page} total={list.length} onPage={setPage} /> : <Pager page={page} total={list.length} onPage={setPage} />}
    </Vertical>
  );
};

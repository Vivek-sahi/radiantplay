import React, { useEffect, useState } from 'react';
import { Button, Illustration, Link, NoData, SearchBar, Select, Table, Tooltip, Typography, Vertical } from '@/components';
import type { TableColumn } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import type { Load } from '../../types';
import { ago, fmtDur, friendly, NOW, fmtRows, fmtSize, PAGE, RANGES, when, type Range } from '../../lib/format';
import { hasDataView, hasFixes, hasRound2, hasSystem, hasUnified, hasV2 } from '../../explorations';
import { exactAt, Hint, SourceMark, StatusText } from '../bits';
import shared from '../shared.module.css';
import { clampPage, ListFoot, nextSort, Pager, sortBy, sortHead, TableFilter, type Sort } from './listBits';
import { laterSuccess } from './loadLinks';
import styles from './queries.module.css';

type SortKey = 't' | 'rows' | 'bytes' | 'ms';
const SORTS: Record<SortKey, (l: Load) => number> = { t: (l) => -l.age, rows: (l) => l.rows, bytes: (l) => l.bytes, ms: (l) => l.ms };

const STATUS = [
  { id: 'any', label: 'Any status' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Failed', label: 'Failed' },
  { id: 'Partly loaded', label: 'Partly loaded' },
];

/**
 * AgentDB > Loads. Loads arrive through the load API, not as queries, so they have their own list.
 * Completed or Failed only: a load in progress is not visible, so there is no running state.
 * Opened from a table's "Last data load", it starts on that table over the last 7 days.
 */
export const LoadsTab: React.FC<{ store: Store; tableFilter?: string }> = ({ store, tableFilter }) => {
  const [status, setStatus] = useState('any');
  const [tables, setTables] = useState<string[]>(tableFilter ? [tableFilter] : []);
  // Exploration 9: one table's data view shows its whole history in the sample (30 days).
  const [range, setRange] = useState<Range>(tableFilter ? (hasDataView(store.exploration) ? '30d' : '7d') : '24h');
  const [sort, setSort] = useState<Sort<SortKey>>({ k: 't', d: -1 });
  const [pageRaw, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const fixes = hasFixes(store.exploration);
  const r2 = hasRound2(store.exploration);
  // Exploration 3: each column has a width, so sorting, filtering or a new row moves nothing.
  // In a narrow window the list sets a tighter width for it (shared.module.css, "Narrow lists").
  const wide = (px: number, name: string): string | undefined => (r2 ? `var(--w-${name}, ${px}px)` : undefined);

  // Arriving again for another table starts the filters over, as the PM prototype does.
  const [seen, setSeen] = useState(tableFilter);
  useEffect(() => {
    if (tableFilter === seen) return;
    setSeen(tableFilter);
    if (!tableFilter) return;
    setStatus('any');
    setTables([tableFilter]);
    setRange('7d');
    setSort({ k: 't', d: -1 });
    setPage(0);
  }, [tableFilter, seen]);

  const first = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(0);
  };

  const minutes = RANGES.find((r) => r.id === range)!.minutes;
  const w = fixes ? search.trim().toLowerCase() : '';
  const list = store.loads.filter(
    (l) =>
      (status === 'any' || l.status === status) &&
      (!tables.length || tables.includes(l.table)) &&
      l.age <= minutes * 60 &&
      (!w || l.table.toLowerCase().includes(w) || l.user.toLowerCase().includes(w)),
  );
  // Exploration 3: how many loads the other filters leave, and how many of them failed, whatever
  // the status filter says (round 2: there was no count of failures anywhere).
  const inScope = store.loads.filter((l) => (!tables.length || tables.includes(l.table)) && l.age <= minutes * 60 && (!w || l.table.toLowerCase().includes(w) || l.user.toLowerCase().includes(w)));
  const failedN = inScope.filter((l) => l.status === 'Failed').length;
  const partlyN = inScope.filter((l) => l.status === 'Partly loaded').length;
  const page = clampPage(pageRaw, list.length);
  const rows = sortBy(list, sort, SORTS).slice(page * PAGE, page * PAGE + PAGE);
  const onSort = (k: SortKey) => {
    setSort(nextSort(sort, k));
    setPage(0);
  };

  const columns: TableColumn<Load>[] = [
    // Exploration 2: the clock time ("last night" can be checked, and two loads of the same hour
    // can be told apart), one line at the table's size; the exact time, to the second, on hover.
    { key: 'age', label: sortHead('Time', 't', sort, onSort), width: wide(168, 'age'), render: (_v, l) => (fixes ? <Hint tip={exactAt(l.age)}>{friendly(NOW - l.age * 1000)}</Hint> : <Hint tip={when(l.age)}>{ago(l.age)}</Hint>) },
    {
      key: 'status',
      label: 'Status',
      width: wide(160, 'status'),
      render: (_v, l) => {
        const status = <StatusText status={l.status} title={l.why || undefined} fixes={fixes} />;
        if (!r2 || l.status !== 'Failed') return status;
        // Exploration 3: a failed load says whether the table was loaded again since.
        const later = laterSuccess(store.loads, l);
        return (
          <span className={shared.hang}>
            {status}
            <Typography variant="footnote" color="gray-light" as="span" noMargin className={`${shared.hangLine} ${styles.under}`}>
              {later ? 'Loaded again since' : 'Not loaded since'}
            </Typography>
          </span>
        );
      },
    },
    {
      key: 'table',
      label: 'Table',
      render: (_v, l) => (
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault();
            // A table name, anywhere, opens the table in Data workspace.
            if (!store.table(l.table)) store.say(`${l.table} no longer exists`);
            else store.go(hasDataView(store.exploration) ? { kind: 'storageTable', id: l.table } : { kind: 'table', id: l.table, tab: 'columns' });
          }}
        >
          {l.table}
        </Link>
      ),
    },
    {
      key: 'source',
      label: 'Source',
      width: wide(160, 'source'),
      render: (_v, l) => {
        const source = store.table(l.table)?.source ?? '';
        if (r2 && source)
          return (
            <span className={shared.sourceFit}>
              <SourceMark name={source} generic />
              <Tooltip content={source} disabled={source.length < 17}>
                <span className={shared.fit}>{source}</span>
              </Tooltip>
            </span>
          );
        return fixes && source ? (
          <span className={shared.source}>
            <SourceMark name={source} />
            {source}
          </span>
        ) : (
          source
        );
      },
    },
    { key: 'rows', label: sortHead('Rows loaded', 'rows', sort, onSort), align: 'right', width: wide(120, 'rows'), render: (_v, l) => (
        // Exploration 10 (blind test, round 3): a CSV upload says whether it added rows or replaced them.
        <span className={shared.num}>
          {hasV2(store.exploration) && l.mode ? `${l.mode === 'replaced' ? 'Replaced' : l.mode === 'added' ? 'Added' : 'Created'} · ` : ''}
          {fmtRows(l.rows)}
        </span>
      ) },
    {
      key: 'bytes',
      label: sortHead('Size', 'bytes', sort, onSort),
      align: 'right',
      width: wide(100, 'bytes'),
      render: (_v, l) =>
        r2 && l.status === 'Failed' ? (
          // Exploration 3: a failed load wrote nothing, so its size is what arrived before it failed.
          <Tooltip content="Received before it failed. Nothing was written.">
            <Typography variant="body-normal" color="gray" as="span" noMargin className={shared.num}>
              {fmtSize(l.bytes)}
            </Typography>
          </Tooltip>
        ) : (
          <span className={shared.num}>{fmtSize(l.bytes)}</span>
        ),
    },
    { key: 'ms', label: sortHead('Time taken', 'ms', sort, onSort), align: 'right', width: wide(116, 'ms'), render: (_v, l) => <span className={shared.num}>{fmtDur(l.ms)}</span> },
    // Exploration 2: every load opens its details. A failed one says so, because the reason is
    // what the person came for (blind test, round 1, task 11: it was a hover on the word "Failed").
    ...(fixes
      ? [
          {
            key: 'act',
            label: '',
            align: 'right',
            minWidth: '130px',
            width: wide(140, 'act'),
            render: (_v: unknown, l: Load) => (
              <span className={styles.rowAct}>
                {hasSystem(store.exploration) ? (
                  // Exploration 5: it opens a dialog, so it is a Radiant Button, not a link.
                  <Button variant="tertiary" size="small" aria-label={`View details of the load into ${l.table}, ${when(l.age)}`} onClick={() => store.setDialog({ kind: 'loadDetails', id: l.id })}>
                    View details
                  </Button>
                ) : (
                <Link
                  href="#"
                  aria-label={r2 ? `View details of the load into ${l.table}, ${when(l.age)}` : l.status === 'Failed' ? `See why the load into ${l.table} failed` : `Details of the load into ${l.table}`}
                  onClick={(e) => {
                    e.preventDefault();
                    store.setDialog({ kind: 'loadDetails', id: l.id });
                  }}
                >
                  {/* Exploration 3 (designer's ruling, 16 Dec): the same words on every row, as in Queries. */}
                  {r2 ? 'View details' : l.status === 'Failed' ? 'See why' : 'Details'}
                </Link>
                )}
              </span>
            ),
          } as TableColumn<Load>,
        ]
      : []),
  ];

  // Exploration 2: with no load at all (a page with no tables), the tab says so.
  if (fixes && store.loads.length === 0) {
    return (
      <div className={styles.none}>
        <NoData illustration={r2 ? <Illustration id="no-data" size="md" /> : undefined} title="No loads yet" description={hasV2(store.exploration) ? 'Each load into a table ThoughtSpot stores shows here, with its time, size and outcome.' : 'Each load into an AgentDB table shows here, with its time, size and outcome.'} />
      </div>
    );
  }
  const pick = (node: React.ReactNode) => (fixes ? <span className={shared.filterSelect}>{node}</span> : node);

  return (
    <Vertical gap={spacing.D}>
      <div className={shared.filters}>
        {fixes && (
          <div className={shared.search}>
            <SearchBar size="md" placeholder="Search by table or sender" value={search} onChange={first(setSearch)} onClear={() => first(setSearch)('')} />
          </div>
        )}
        {pick(<Select size="basic" fullWidth={fixes} options={STATUS} value={status} onChange={first(setStatus)} aria-label="Status" />)}
        <TableFilter store={store} value={tables} onChange={first(setTables)} fixes={fixes} />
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
        {r2 && (
          <Typography variant="body-normal" color="gray" as="span" noMargin className={`${shared.tally} ${shared.num}`} aria-live="polite">
            {inScope.length} {inScope.length === 1 ? 'load' : 'loads'}, {failedN} failed{partlyN ? `, ${partlyN} partly loaded` : ''}
          </Typography>
        )}
      </div>
      <div className={r2 ? `${shared.tableWrap} ${styles.list} ${shared.colsFixed} ${shared.colsLoads}` : `${shared.tableWrap} ${styles.list}`}>
        <Table
          hoverable
          rowKey="id"
          data={rows as unknown as Record<string, unknown>[]}
          // Exploration 9: the load's sender (the pipeline or person that sent it), not the table's free-text Source label.
          columns={(hasUnified(store.exploration) ? columns.map((c) => (c.key === 'source' ? { ...c, label: 'Sent by', render: (_v: unknown, l: Load) => l.user } : c)) : columns) as unknown as TableColumn<Record<string, unknown>>[]}
          emptyMessage="Nothing matches these filters."
        />
      </div>
      {r2 ? <ListFoot page={page} total={list.length} onPage={setPage} /> : <Pager page={page} total={list.length} onPage={setPage} />}
    </Vertical>
  );
};

import React, { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Icon, Link, Pagination, Popover, SearchBar, Typography } from '@/components';
import { hasSystem } from '../../explorations';
import { CopyButton } from '../bits';
import type { Store } from '../../store';
import type { Query } from '../../types';
import { PAGE } from '../../lib/format';
import shared from '../shared.module.css';
import styles from './queries.module.css';

/** Shared by the Queries and Loads lists: sorting, paging and the table filter, as the PM prototype has them. */

export type Sort<K extends string> = { k: K; d: 1 | -1 };

/** Sorts a copy of the list by one getter, ascending or descending. */
export function sortBy<T, K extends string>(list: T[], sort: Sort<K>, get: Record<K, (row: T) => number>): T[] {
  const g = get[sort.k];
  return list.slice().sort((a, b) => {
    const x = g(a);
    const y = g(b);
    return (x < y ? -1 : x > y ? 1 : 0) * sort.d;
  });
}

/** Clicking the heading it is sorted by flips the direction; any other heading starts descending. */
export function nextSort<K extends string>(sort: Sort<K>, k: K): Sort<K> {
  return sort.k === k ? { k, d: sort.d > 0 ? -1 : 1 } : { k, d: -1 };
}

/**
 * A column heading that sorts. The list is sorted before it is cut into pages, so the sorting is
 * done here and not by the Table (which would only sort the page it is given).
 */
export function sortHead<K extends string>(label: string, k: K, sort: Sort<K>, onSort: (k: K) => void): string {
  const on = sort.k === k;
  const node = (
    <button type="button" className={styles.sortHead} onClick={() => onSort(k)} aria-label={`Sort by ${label.toLowerCase()}`}>
      <span>{label}</span>
      <span className={on ? styles.sortOn : styles.sortOff}>
        <Icon name={on ? (sort.d > 0 ? 'arrow-up' : 'arrow-down') : 'sort'} size="xs" />
      </span>
    </button>
  );
  // Table types a heading as text but renders whatever it is given.
  return node as unknown as string;
}

/** "Page 1 of 7", Previous, Next. */
export const Pager: React.FC<{ page: number; total: number; onPage: (page: number) => void }> = ({ page, total, onPage }) => {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  return (
    <div className={styles.pager}>
      <Typography variant="body-normal" color="gray" as="span" noMargin>
        Page {page + 1} of {pages}
      </Typography>
      <Button variant="secondary" size="small" disabled={page <= 0} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <Button variant="secondary" size="small" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </div>
  );
};

/** Keeps the page inside the list when a filter shortens it. */
export const clampPage = (page: number, total: number): number => Math.min(page, Math.max(1, Math.ceil(total / PAGE)) - 1);

/** The tables filter: a search and a checkbox per table. */
export const TableFilter: React.FC<{ store: Store; value: string[]; onChange: (tables: string[]) => void; /** Exploration 2: looks like the Selects beside it. */ fixes?: boolean }> = ({ store, value, onChange, fixes }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const n = value.length;
  const w = query.trim().toLowerCase();
  const all = store.tables.filter((t) => !w || t.id.toLowerCase().includes(w));
  const cut = all.slice(0, 50);

  const content = (
    <div className={styles.pop}>
      <Typography variant="content-label" color="base" noMargin>
        Table ({n})
      </Typography>
      <SearchBar size="sm" placeholder="Search" value={query} onChange={setQuery} onClear={() => setQuery('')} />
      <div className={styles.popList}>
        {cut.map((t) => (
          <Checkbox
            key={t.id}
            label={t.id}
            checked={value.includes(t.id)}
            onChange={(checked) => onChange(checked ? value.concat(t.id) : value.filter((x) => x !== t.id))}
          />
        ))}
        {cut.length === 0 && (
          <Typography variant="footnote" color="gray-light" noMargin>
            No table matches.
          </Typography>
        )}
        {all.length > 50 && (
          <Typography variant="footnote" color="gray-light" noMargin>
            Showing the first 50. Search to narrow.
          </Typography>
        )}
      </div>
      <div className={styles.popFoot}>
        {hasSystem(store.exploration) ? (
          // Exploration 5: Clear and Done act, so they are Radiant Buttons, not links.
          <>
            <Button variant="tertiary" size="small" onClick={() => onChange([])}>
              Clear
            </Button>
            <Button variant="primary" size="small" onClick={() => setOpen(false)}>
              Done
            </Button>
          </>
        ) : (
          <>
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onChange([]);
            }}
          >
            Clear
          </Link>
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
            }}
          >
            Done
          </Link>
          </>
        )}
      </div>
    </div>
  );

  return (
    <Popover
      content={content}
      placement="bottom-start"
      isOpen={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setQuery('');
      }}
    >
      <Button variant="secondary" icon="chevron-down" iconPosition="trailing" aria-expanded={open} aria-label={fixes ? `Tables: ${n ? value.join(', ') : 'all'}` : undefined} className={fixes ? shared.filterLike : undefined}>
        {n ? (n === 1 ? value[0] : `Tables (${n})`) : 'All tables'}
      </Button>
    </Popover>
  );
};

/** The stop square, as the PM prototype draws it. */
export const StopIcon: React.FC = () => (
  <svg className={styles.stopIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
);

/**
 * Exploration 3: the foot of a list. Radiant's Pagination.Range ("Showing 1-15 of 95 results" and
 * two arrows) in place of the hand-made "Page 1 of 1" with two disabled buttons (blind test,
 * round 2). The row keeps its height when there is nothing to page, so the page does not jump.
 */
export const ListFoot: React.FC<{ page: number; total: number; onPage: (page: number) => void }> = ({ page, total, onPage }) => (
  <div className={shared.listFoot}>
    {total > 0 && <Pagination.Range currentPage={page + 1} totalPages={Math.max(1, Math.ceil(total / PAGE))} itemsPerPage={PAGE} totalItems={total} onPageChange={(p) => onPage(p - 1)} />}
  </div>
);

/* Exploration 3: a running query keeps running while the person looks at it (blind test, round 2,
   task 10: "2 m 14 s so far" stood still, so the page did not look live). The prototype's clock is
   fixed, so this counts the seconds since the prototype opened and adds them to what the query had
   run by then. What it has read grows at the same rate. */
const OPENED = Date.now();
const sinceOpen = (): number => Math.floor((Date.now() - OPENED) / 1000);

/** Seconds since the prototype opened, updated every second while `on`. */
export function useTick(on: boolean): number {
  const [n, setN] = useState(sinceOpen);
  useEffect(() => {
    if (!on) return;
    const t = window.setInterval(() => setN(sinceOpen()), 1000);
    return () => window.clearInterval(t);
  }, [on]);
  return on ? n : 0;
}

/** A running query as it stands `tick` seconds on: how long it has run and how much it has read. */
export const runningNow = (q: Query, tick: number): { ms: number; scanB: number } => {
  const ms = q.ms + tick * 1000;
  return { ms, scanB: q.ms ? (q.scanB * ms) / q.ms : q.scanB };
};

/** The seconds to add to a running query when it is stopped now. */
export const tickNow = sinceOpen;

/**
 * Why a load or query failed, in the query view and the load details: a heading with Copy, the
 * reason in a Radiant Alert (failure), then what to try next. The reason stays selectable text.
 */
export const Reason: React.FC<{ heading: string; text: string; advice: string }> = ({ heading, text, advice }) => (
  <div className={styles.reason} role="group" aria-label={heading}>
    <div className={styles.reasonHead}>
      <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
        {heading}
      </Typography>
      <CopyButton text={text} what="the reason" />
    </div>
    <div className={styles.reasonAlert}>
      <Alert status="failure" variant="section-multiline" dismissible={false} message={text} />
    </div>
    <div className={shared.nextStep}>
      <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
        What to try next
      </Typography>
      <Typography variant="body-normal" color="gray" noMargin>
        {advice}
      </Typography>
    </div>
  </div>
);

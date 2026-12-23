// Exploration 7, "Unified": Data objects, Tables. The product's page (Vivek's screenshot, 18 Dec),
// without the recently-opened cards, which are being removed. Every table is here: tables from
// warehouse and Iceberg connections, which only point at data elsewhere, and the tables ThoughtSpot
// holds. Two columns are the exploration: where a table's rows live, and semantic search.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionMenu, ActionMenuItem, ActionMenuItemGroup, Avatar, Button, Chip, Link, SearchBar, Table, Tabs, Typography, Vertical } from '@/components';
import type { TableColumn } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import { hasAddButton, hasV2 } from '../../explorations';
import { AddDataMenu } from './AddDataMenu';
import type { AgentTable } from '../../types';
import { livesIn, madeOf } from '../../data/tables';
import { agoStamp, exact, isTextType, ME, stampMs } from '../../lib/format';
import { Hint, SourceMark, Status } from '../bits';
import { semReason } from '../table/semantic';
import shared from '../shared.module.css';
import css from './unified.module.css';

type Row = AgentTable & Record<string, unknown>;


/** What the Source column names: the connection, or ThoughtSpot for the tables it holds. */
const sourceOf = (store: Store, t: AgentTable): { mark: string; name: string } => {
  if (t.warehouse) {
    const c = store.conns.find((x) => x.id === t.warehouse!.connId);
    return { mark: c?.type ?? t.source, name: c?.name ?? t.source };
  }
  if (t.iceberg) return { mark: 'Iceberg', name: store.conns.find((x) => x.id === t.iceberg!.connId)?.name ?? 'Iceberg' };
  return { mark: 'ThoughtSpot', name: 'ThoughtSpot' };
};

/** Where the rows live, in words, with how a table ThoughtSpot holds came in. */
const livesText = (store: Store, t: AgentTable): { main: string; sub?: string } => {
  const where = livesIn(t);
  if (where === 'warehouse') return { main: sourceOf(store, t).mark, sub: 'Points at the warehouse' };
  if (where === 'lake') return { main: 'Iceberg lake', sub: 'Queried in place' };
  return { main: 'ThoughtSpot', sub: madeOf(t) === 'csv' ? 'From a CSV upload' : 'From Table DDL' };
};

/** Semantic search for a row: On, Off or Unavailable, with the reason on hover. */
const Semantic: React.FC<{ t: AgentTable }> = ({ t }) => {
  // Designer's rulings, 18 Dec: not in the face of warehouse tables (the cell stays empty); AgentDB
  // tables, Iceberg included, have it.
  if (livesIn(t) === 'warehouse') return null;
  const why = semReason(t, true);
  if (why) return <Status tone="neutral" icon="info-circle" label="Unavailable" tip={why} quiet focusable />;
  const text = t.cols.filter((c) => isTextType(c.type));
  // Exploration 10 (blind test, round 3): a column whose index is building counts as On, as on the table page.
  const on = text.filter((c) => c.semantic === 'on' || c.semantic === 'building').length;
  return on ? <Status tone="success" label="On" tip={`On for ${on} of ${text.length} text columns`} focusable /> : <Status tone="neutral" icon="cross-circle" label="Off" tip="Turn it on in the table's Columns grid." quiet focusable />;
};

/**
 * The row menu, by kind of table (designer's rulings, 18 Dec). A pointer changes at its source. A
 * CSV table loads again by appending or replacing rows, and has no Empty. A pipeline table loads
 * from its pipeline, can be emptied, and changes structure with DDL.
 */
const RowMenu: React.FC<{ store: Store; t: AgentTable }> = ({ store, t }) => {
  const open = () => store.go({ kind: 'table', id: t.id, tab: 'columns' });
  const loads = () => store.go({ kind: 'agentdb', tab: 'loads', loadsTable: t.id });
  const alter = () => store.setDialog({ kind: 'ddl', table: t.id, start: 'alter' });
  // PRD 4.1: a CSV table is deleted with a plain confirm; a Table DDL table drops in the SQL editor (PM's design).
  const drop = () => store.setDialog(madeOf(store.table(t.id)!) === 'csv' ? { kind: 'deleteTable', table: t.id } : { kind: 'ddl', preset: `DROP TABLE ${t.id}`, table: t.id, start: 'drop' });
  const where = livesIn(t);
  const csv = where === 'thoughtspot' && madeOf(t) === 'csv';
  return (
    <ActionMenu
      placement="bottom-end"
      trigger={
        <Button variant="tertiary" size="small" iconOnly icon="more" aria-label={`More actions for ${t.id}`} title="More actions">
          More
        </Button>
      }
    >
      <ActionMenuItemGroup>
        <ActionMenuItem label="Open" onClick={open} />
        {where === 'warehouse' && <ActionMenuItem label="View connection" onClick={() => store.go({ kind: 'connection', id: t.warehouse!.connId })} />}
        {where === 'lake' && <ActionMenuItem label="View connection" onClick={() => store.go({ kind: 'connection', id: t.iceberg!.connId })} />}
        {where === 'thoughtspot' && <ActionMenuItem label="View loads" onClick={loads} />}
      </ActionMenuItemGroup>
      {where === 'warehouse' && (
        <ActionMenuItemGroup>
          {/* Shown, not hidden, so people learn it exists: it needs the data in ThoughtSpot. */}
          <ActionMenuItem label="Turn on semantic search: needs data in ThoughtSpot" disabled />
        </ActionMenuItemGroup>
      )}
      {where === 'thoughtspot' && (
        <ActionMenuItemGroup>
          {csv ? <ActionMenuItem label="Load CSV" onClick={() => store.go({ kind: 'csv', into: t.id })} /> : <ActionMenuItem label="Load data" onClick={() => store.setDialog({ kind: 'load', table: t.id })} />}
          {!csv && <ActionMenuItem label="Alter table" onClick={alter} />}
          {!csv && <ActionMenuItem label="Empty table" onClick={() => store.setDialog({ kind: 'empty', table: t.id })} />}
        </ActionMenuItemGroup>
      )}
      {where === 'thoughtspot' && (
        <ActionMenuItemGroup>
          <ActionMenuItem label={csv ? 'Delete table' : 'Drop table'} destructive onClick={drop} />
        </ActionMenuItemGroup>
      )}
    </ActionMenu>
  );
};

export const DataObjectsPage: React.FC<{ store: Store }> = ({ store }) => {
  const [scope, setScope] = useState<'all' | 'yours'>('all');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  /** Tables added while the page is open keep a "New" tag. */
  const [, setRecent] = useState<string[]>([]);
  const { flash, setFlash } = store;

  // A table just added or changed is scrolled to and marked, as in the AgentDB list.
  useEffect(() => {
    if (!flash) return;
    if (flash.kind === 'new') setRecent((r) => Array.from(new Set(r.concat(flash.ids ?? [flash.id]))));
    const scroll = window.setTimeout(() => document.querySelector(`[data-row="${flash.id}"]`)?.closest('tr')?.scrollIntoView({ block: 'center' }), 80);
    const clear = window.setTimeout(() => setFlash(null), 3400);
    return () => {
      window.clearTimeout(scroll);
      window.clearTimeout(clear);
    };
  }, [flash, setFlash]);

  const q = query.trim().toLowerCase();
  const rows: Row[] = useMemo(
    () =>
      store.tables
        .filter((t) => scope === 'all' || t.author === ME)
        .filter((t) => !q || t.id.toLowerCase().includes(q) || t.author.toLowerCase().includes(q))
        .slice()
        .sort((a, b) => stampMs(b.modified) - stampMs(a.modified)) as Row[],
    [store.tables, scope, q],
  );

  // Exploration 10 (blind test, round 3): at 1440 px the row menu and Author stay in view, so the columns are narrower.
  const v2 = hasV2(store.exploration);
  const w = (v1: string, v2w: string): string => (v2 ? v2w : v1);
  const columns: TableColumn<Row>[] = [
    {
      key: 'id',
      label: 'Name',
      render: (_v, t) => (
        <span className={css.name} data-row={t.id}>
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              store.go({ kind: 'table', id: t.id, tab: 'columns' });
            }}
          >
            {t.id}
          </Link>
        </span>
      ),
    },
    { key: 'type', label: 'Type', width: w('88px', '60px'), render: () => 'Table' },
    {
      key: 'source',
      label: 'Source',
      width: w('200px', '150px'),
      render: (_v, t) => {
        const s = sourceOf(store, t);
        return (
          <span className={css.source}>
            <SourceMark name={s.mark} generic />
            <span className={css.fit}>{s.name}</span>
          </span>
        );
      },
    },
    {
      key: 'lives',
      label: 'Data lives in',
      width: w('200px', '150px'),
      render: (_v, t) => {
        const l = livesText(store, t);
        return (
          <span className={css.stack}>
            <Typography variant="body-normal" color="base" as="span" noMargin>
              {l.main}
            </Typography>
            {l.sub && (
              <Typography variant="footnote" color="gray" as="span" noMargin>
                {l.sub}
              </Typography>
            )}
          </span>
        );
      },
    },
    { key: 'semantic', label: 'Semantic search', width: w('160px', '128px'), render: (_v, t) => <Semantic t={t} /> },
    {
      key: 'tags',
      label: 'Tags',
      width: w('220px', '140px'),
      render: (_v, t) => (t.warehouse?.tags?.length ? <span className={css.tags}>{t.warehouse.tags.map((g) => <Chip key={g} type="attribute" label={g} />)}</span> : null),
    },
    { key: 'author', label: 'Author', width: w('168px', '132px'), render: (_v, t) => <Avatar name={t.author} size="s" showName namePosition="right" /> },
    {
      key: 'modified',
      label: 'Last modified',
      width: w('140px', '112px'),
      render: (_v, t) => <Hint tip={exact(stampMs(t.modified))}>{agoStamp(t.modified)}</Hint>,
    },
    { key: 'menu', label: '', align: 'right', width: w('56px', '48px'), render: (_v, t) => <RowMenu store={store} t={t} /> },
  ];

  const [addOpen, setAddOpen] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!addOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!addRef.current?.contains(e.target as Node)) setAddOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [addOpen]);

  return (
    <div className={shared.page}>
      <Vertical gap={spacing.F}>
        <div className={css.titleRow}>
          <Typography variant="page-title" color="base" as="h1" noMargin>
            Data objects
          </Typography>
          <Tabs
            tabs={[
              { id: 'all', label: 'All' },
              { id: 'yours', label: 'Yours' },
            ]}
            activeTab={scope}
            onTabChange={(id) => setScope(id as 'all' | 'yours')}
          />
          {/* Exploration 12 (round 4 test arm): a visible way in, the same menu as the + beside "Data workspace". */}
          {hasAddButton(store.exploration) && (
            <div className={css.addData} ref={addRef}>
              <Button variant="primary" icon="plus" onClick={() => setAddOpen((o) => !o)} aria-expanded={addOpen}>
                Add data
              </Button>
              {addOpen && (
                <div className={css.addDataMenu}>
                  <AddDataMenu store={store} close={() => setAddOpen(false)} />
                </div>
              )}
            </div>
          )}
        </div>
        <div className={css.filters}>
          <div className={css.search}>
            <SearchBar size="md" placeholder="Search" value={query} onChange={setQuery} onClear={() => setQuery('')} />
          </div>
          {/* Designer's ruling, 18 Dec: this exploration is about the Tables type only. */}
          <Chip type="filter" label="Type" filterValue="Tables" />
        </div>
        <div className={`${shared.tableWrap} ${v2 ? css.listV2 : css.list}`}>
          <Table
            rowKey="id"
            hoverable
            selectable
            selectedKeys={picked}
            onSelectionChange={setPicked}
            data={rows as unknown as Record<string, unknown>[]}
            columns={columns as unknown as TableColumn<Record<string, unknown>>[]}
          />
        </div>
        <div className={css.pager}>
          <Typography variant="body-normal" color="gray" as="span" noMargin>
            Showing 1 - {Math.min(20, rows.length)}
          </Typography>
          {rows.length > 20 && (
            <Button variant="tertiary" size="small" icon="chevron-right" iconPosition="trailing">
              Next
            </Button>
          )}
        </div>
      </Vertical>
    </div>
  );
};

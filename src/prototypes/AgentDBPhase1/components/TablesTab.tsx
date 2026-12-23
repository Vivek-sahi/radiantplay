import React, { useEffect, useMemo, useState } from 'react';
import { ActionMenu, ActionMenuItem, ActionMenuItemGroup, Button, Card, Link, SearchBar, Select, Table, Tooltip, Typography, Vertical, Icon } from '@/components';
import type { TableColumn } from '@/components';
import { spacing } from '@tokens/spacing';
import { sysVar } from '@tokens/colors';
import type { Store } from '../store';
import type { AgentTable } from '../types';
import { agoStamp, exact, isTextType, PAGE, parseRows, RANGES, SEM_MAX, stampMs, type Range } from '../lib/format';
import { ListFoot } from './queries/listBits';
import { ddlOf, isPointer, MADE_LABEL, madeOf } from '../data/tables';
import { canLoad, ddlOptionOf, hasDataView, hasFixes, hasReview, hasRound2, hasSystem, hasTypes, hasUnified, hasV2, showsDdl } from '../explorations';
import { copyText, Hint, SourceMark, Status } from './bits';
import { FlipMenu } from './FlipMenu';
import { NoTables } from './PageStates';
import { cacheTotals } from './unified/CachedModelsTab';
import styles from './shared.module.css';

/** Queries and Data read for each range, as the PM prototype shows them. */
const USAGE: Record<Range, { queries: string; queriesUnit: string; read: string; readUnit: string }> = {
  '24h': { queries: '48.5', queriesUnit: 'K', read: '6.3', readUnit: 'TB' },
  '7d': { queries: '318', queriesUnit: 'K', read: '41.2', readUnit: 'TB' },
  '30d': { queries: '1.3', queriesUnit: 'M', read: '171', readUnit: 'TB' },
};

const Kpi: React.FC<{ label: string; value: React.ReactNode; unit?: string; sub?: string }> = ({ label, value, unit, sub }) => (
  <Card className={styles.kpi}>
    <Typography variant="footnote" color="gray-light" noMargin>
      {label}
    </Typography>
    {/* 23 Dec (Radiant check): the number and its unit render through Typography, not CSS-sized text. */}
    <Typography variant="page-title" as="div" noMargin>
      {value}
      {unit && (
        <Typography variant="body-normal" color="gray" as="span" noMargin>
          {' '}
          {unit}
        </Typography>
      )}
    </Typography>
    {sub && (
      <Typography variant="footnote" color="gray-light" noMargin>
        {sub}
      </Typography>
    )}
  </Card>
);

type Row = AgentTable & { rowsN: number; modifiedMs: number };

/** Logos Radiant Play already ships, by source name. Other sources show a letter tile. */
const LOGOS: Record<string, string> = {
  Snowflake: '/logos/snowflake.svg',
  Databricks: '/logos/databricks.svg',
  BigQuery: '/logos/bigquery.svg',
  Redshift: '/logos/redshift.svg',
  Postgres: '/logos/postgres.svg',
};

/** A source as its logo and name. Review, 16 Dec: logos make the source clearer at a glance. */
const Source: React.FC<{ name: string }> = ({ name }) => (
  <span className={styles.source}>
    {LOGOS[name] ? <img className={styles.sourceLogo} src={LOGOS[name]} alt="" /> : <span className={styles.sourceTile} aria-hidden>{name.charAt(0).toUpperCase()}</span>}
    {name}
  </span>
);

/** Where semantic search stands for a table, in one line. Review, 16 Dec: the list did not say. */
const Semantic: React.FC<{ t: AgentTable }> = ({ t }) => {
  const off = (why: string) => (
    <Hint tip={why}>
      <Typography variant="body-normal" color="gray-light" as="span" noMargin>
        Not available
      </Typography>
    </Hint>
  );
  if (t.iceberg) return off('Iceberg tables are queried in place');
  if (parseRows(t.rows) > SEM_MAX) return off('Over 1 million rows');
  const text = t.cols.filter((c) => isTextType(c.type));
  if (!text.length) return off('No text columns');
  const on = text.filter((c) => c.semantic === 'on').length;
  // Radiant pieces only: an icon from the set and text. No hand-drawn status dot.
  if (text.some((c) => c.semantic === 'building'))
    return (
      <span className={styles.status}>
        <Icon name="info-circle" size="s" color={sysVar('content-information')} aria-hidden />
        <Typography variant="body-normal" color="base" as="span" noMargin>
          Building index
        </Typography>
      </span>
    );
  if (!on)
    return (
      <Typography variant="body-normal" color="gray-light" as="span" noMargin>
        Off
      </Typography>
    );
  return (
    <span className={styles.status}>
      <Icon name="checkmark-circle" size="s" color={sysVar('content-success')} aria-hidden />
      <Typography variant="body-normal" color="base" as="span" noMargin>
        On for {on} of {text.length} text {text.length === 1 ? 'column' : 'columns'}
      </Typography>
    </span>
  );
};

/**
 * Exploration 2: semantic search for a table, as one of three values: On, Off or Unavailable, each
 * a Radiant Icon and a word. Nothing to click in the cell (designer's ruling, 16 Dec). The reason
 * for Unavailable and the column count for On show in a Radiant Tooltip.
 */
const SemanticFixed: React.FC<{ t: AgentTable }> = ({ t }) => {
  const off = (why: string) => <Status tone="neutral" icon="minus" label="Unavailable" tip={why} quiet />;
  if (t.iceberg) return off('Iceberg tables are queried in place');
  if (parseRows(t.rows) > SEM_MAX) return off('Over 1 million rows');
  const text = t.cols.filter((c) => isTextType(c.type));
  if (!text.length) return off('No text columns');
  const on = text.filter((c) => c.semantic === 'on').length;
  const building = text.filter((c) => c.semantic === 'building').length;
  const of = `${text.length} text ${text.length === 1 ? 'column' : 'columns'}`;
  if (on || building) return <Status tone="success" label="On" tip={building ? `On for ${on} of ${of}. Building the index for ${building} more.` : `On for ${on} of ${of}`} />;
  return <Status tone="neutral" icon="cross-circle" label="Off" tip={`Off for all ${of}`} quiet />;
};

/**
 * Exploration 3: the same three values, On, Off or Unavailable, and nothing to click (designer's
 * ruling). Blind test, round 2: "Unavailable" showed on most rows with no reason to be found, and a
 * dash for its icon read as an empty cell. Here all three are a round icon and a word; the reason
 * shows in a Radiant Tooltip on hover and on keyboard focus, and is read out with the value. The
 * tooltip also says where the setting is, because the list has no control for it.
 */
const SemanticR2: React.FC<{ t: AgentTable; /** Exploration 10: one rule everywhere, so Iceberg tables have semantic search. */ v2?: boolean }> = ({ t, v2: hasV2Ex }) => {
  const off = (why: string) => <Status tone="neutral" icon="info-circle" label="Unavailable" tip={why} quiet focusable />;
  if (t.iceberg && !hasV2Ex) return off('Iceberg tables are queried in place. Semantic search is not available for them.');
  if (!t.iceberg && parseRows(t.rows) > SEM_MAX) return off(`${t.id} has ${t.rows} rows. Semantic search works on tables of up to 1 million rows.`);
  const text = t.cols.filter((c) => isTextType(c.type));
  if (!text.length) return off(`${t.id} has no text columns. Semantic search works on text columns.`);
  const on = text.filter((c) => c.semantic === 'on').length;
  const building = text.filter((c) => c.semantic === 'building').length;
  const of = `${text.length} text ${text.length === 1 ? 'column' : 'columns'}`;
  const where = hasV2Ex ? 'in the table’s Columns grid' : 'in the table’s AgentDB properties tab';
  if (on || building)
    return <Status tone="success" label="On" focusable tip={`${building ? `On for ${on} of ${of}. Building the index for ${building} more.` : `On for ${on} of ${of}.`} Change it ${where}.`} />;
  return <Status tone="neutral" icon="cross-circle" label="Off" quiet focusable tip={`Off for ${text.length === 1 ? 'its 1 text column' : `all ${of}`}. Turn it on ${where}.`} />;
};

/** Exploration 2: what the Rows and Size cells say for an Iceberg table, in place of a blank. */
const External: React.FC = () => (
  <Hint tip="Queried in place in your Iceberg catalog. ThoughtSpot holds no copy, so no count or size shows here.">
    <Typography variant="body-normal" color="gray" as="span" noMargin>
      External
    </Typography>
  </Hint>
);

/**
 * AgentDB > Tables. Four totals, then the list. A table name opens the table in Data workspace,
 * where columns, DDL and the rest live. Nothing is rebuilt here.
 */
export const TablesTab: React.FC<{ store: Store }> = ({ store }) => {
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<Range>('24h');
  const review = hasReview(store.exploration);
  const fixes = hasFixes(store.exploration);
  const r2 = hasRound2(store.exploration);
  const types = hasTypes(store.exploration);
  // Exploration 7: this is the Storage page's list, so it holds only the tables ThoughtSpot stores.
  // Exploration 9 (designer's ruling, 18 Dec): Storage holds what came in through AgentDB, Iceberg included; nothing from a warehouse.
  const all = hasDataView(store.exploration) ? store.tables.filter((t) => !t.warehouse) : hasUnified(store.exploration) ? store.tables.filter((t) => !isPointer(t)) : store.tables;
  const flash = fixes ? store.flash : null;
  const { setFlash } = store;
  /** Exploration 3: the row whose menu is open. It is marked for as long as the menu shows. */
  const [menuFor, setMenuFor] = useState<string | null>(null);
  /** Exploration 3: tables added since the list opened. They keep a "New" tag while the list stays open. */
  const [, setRecent] = useState<string[]>([]);
  const flashed = flash ? (flash.ids ?? [flash.id]) : [];

  // Exploration 2: a table that was just added or changed is scrolled to and tinted for a moment,
  // so the person sees what happened without hunting (blind test, round 1, tasks 1 and 4).
  useEffect(() => {
    if (!flash) return;
    setQuery('');
    if (flash.kind === 'new') setRecent((r) => Array.from(new Set(r.concat(flash.ids ?? [flash.id]))));
    const scroll = window.setTimeout(() => {
      document.querySelector('[data-flash="true"]')?.closest('tr')?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, 80);
    const clear = window.setTimeout(() => setFlash(null), 3400);
    return () => {
      window.clearTimeout(scroll);
      window.clearTimeout(clear);
    };
  }, [flash, setFlash]);

  // Table DDL option D: changes to a table start here, from its menu, not from a template in the dialog.
  const fromTable = ddlOptionOf(store) === 'd';
  const u = USAGE[review ? '24h' : range];
  const rangeLabel = RANGES.find((r) => r.id === (review ? '24h' : range))!.label;

  const q = query.trim().toLowerCase();
  const shown: Row[] = useMemo(
    () =>
      all
        .filter((t) => !q || t.id.toLowerCase().includes(q) || t.author.toLowerCase().includes(q))
        .map((t) => ({ ...t, rowsN: parseRows(t.rows), modifiedMs: store.exploration === 'phase1' ? stampMs(t.modified) : t.iceberg ? 0 : stampMs(t.loaded) || 0 })),
    [all, q],
  );
  const gb = all.reduce((a, t) => a + t.gb, 0);
  // Designer's feedback, 23 Dec: the list pages with Radiant's Pagination, as Queries and Loads do.
  const paged = store.exploration !== 'phase1';
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE));
  const onPage = Math.min(page, pageCount - 1);
  const visible = paged ? shown.slice(onPage * PAGE, onPage * PAGE + PAGE) : shown;

  const columns: TableColumn<Row>[] = [
    {
      key: 'id',
      label: 'Name',
      sortable: true,
      render: (_v, t) => {
        const name = (
          <Link
            href="#"
            title={`Open ${t.id} in Data workspace`}
            onClick={(e) => {
              e.preventDefault();
              // Exploration 9: from Storage, a table opens as data, not as the logical table.
              store.go(hasDataView(store.exploration) ? { kind: 'storageTable', id: t.id } : { kind: 'table', id: t.id, tab: 'columns' });
            }}
          >
            {t.id}
          </Link>
        );
        if (!fixes) return name;
        if (r2) {
          // Exploration 3: the name stays on the row's centre line, level with the other cells, and
          // the catalog table hangs under it (round 2: Iceberg names sat higher than the rest).
          // Every table added together is marked, and keeps a "New" tag while the list is open.
          return (
            <span className={styles.hang} data-flash={flashed.includes(t.id)}>
              {name}
              {t.iceberg && (
                <Typography variant="footnote" color="gray-light" as="span" noMargin className={styles.hangLine}>
                  {t.iceberg.table} in {store.conns.find((c) => c.id === t.iceberg!.connId)?.name ?? 'Iceberg'}
                </Typography>
              )}
            </span>
          );
        }
        // Exploration 2: the row to mark carries data-flash, and an Iceberg table says where it lives.
        return (
          <span className={styles.twoLine} data-flash={flash?.id === t.id}>
            {name}
            {t.iceberg && (
              <Typography variant="footnote" color="gray-light" as="span" noMargin>
                {t.iceberg.table} in {store.conns.find((c) => c.id === t.iceberg!.connId)?.name ?? 'Iceberg'}
              </Typography>
            )}
          </span>
        );
      },
    },
    { key: 'author', label: 'Author', width: r2 ? 'var(--w-author, 128px)' : undefined },
    {
      key: 'source',
      label: 'Source',
      width: r2 ? 'var(--w-source, 168px)' : undefined,
      render: (_v, t) =>
        r2 ? (
          // Exploration 3: a typed source label can be any length, so it ends in an ellipsis inside
          // its column and shows in full on hover. A source with no logo gets a plain data icon.
          <span className={styles.sourceFit}>
            <SourceMark name={t.source} generic />
            <Tooltip content={t.source} disabled={t.source.length < 17}>
              <span className={styles.fit}>{t.source}</span>
            </Tooltip>
          </span>
        ) : fixes ? (
          <span className={styles.source}>
            <SourceMark name={t.source} />
            {t.source}
          </span>
        ) : review ? (
          <Source name={t.source} />
        ) : (
          t.source
        ),
    },
    // Exploration 4: how the table was made, beside where its data comes from. A CSV upload says on
    // hover why it has no Load data.
    // Designer's feedback, 23 Dec: no Type column; Source already says Table DDL, CSV or Iceberg.
    ...(types && false
      ? [
          {
            key: 'made',
            label: 'Type',
            width: 'var(--w-made, 120px)',
            render: (_v: unknown, t: Row) =>
              madeOf(t) === 'csv' ? (
                <Hint tip={hasUnified(store.exploration) ? 'Made from a CSV file. Upload a new file to add rows or replace them.' : 'Made from a CSV file. A CSV always makes a new table, so new data is a new upload under a new name.'}>{MADE_LABEL.csv}</Hint>
              ) : (
                hasUnified(store.exploration) && madeOf(t) === 'mcp' ? MADE_LABEL.ddl : MADE_LABEL[madeOf(t)]
              ),
          } as TableColumn<Row>,
        ]
      : []),
    ...(review
      ? [
          {
            key: 'semantic',
            label: 'Semantic search',
            width: r2 ? 'var(--w-semantic, 148px)' : undefined,
            render: (_v: unknown, t: Row) => (r2 ? <SemanticR2 t={t} v2={hasV2(store.exploration)} /> : fixes ? <SemanticFixed t={t} /> : <Semantic t={t} />),
          } as TableColumn<Row>,
        ]
      : []),
    { key: 'rowsN', label: 'Rows', align: 'right', sortable: true, width: r2 ? 'var(--w-rowsN, 92px)' : undefined, render: (_v, t) => (fixes && t.iceberg ? <External /> : <span className={styles.num}>{t.rows}</span>) },
    { key: 'gb', label: 'Size', align: 'right', sortable: true, width: r2 ? 'var(--w-gb, 96px)' : undefined, render: (_v, t) => (fixes && t.iceberg ? <External /> : <span className={styles.num}>{t.size}</span>) },
    {
      key: 'modifiedMs',
      // Designer's feedback, 23 Dec (every exploration): Last loaded, not Table modified. Iceberg is read in place, so it has none.
      label: store.exploration === 'phase1' ? 'Table modified' : 'Last loaded',
      sortable: true,
      width: r2 ? 'var(--w-modifiedMs, 148px)' : undefined,
      // Exploration 3: the exact time behind "6 days ago" names the month, so it cannot be misread.
      render: (_v, t) => {
        if (store.exploration === 'phase1') return <Hint tip={t.modified}>{agoStamp(t.modified)}</Hint>;
        if (t.iceberg) return '—';
        if (!t.loaded || Number.isNaN(stampMs(t.loaded))) return 'Not loaded yet';
        return <Hint tip={r2 ? exact(stampMs(t.loaded)) : t.loaded}>{agoStamp(t.loaded)}</Hint>;
      },
    },
    {
      key: 'load',
      label: '',
      align: 'right',
      width: r2 ? 'var(--w-load, 136px)' : undefined,
      render: (_v, t) => {
        const loadLink = !canLoad(t, store.exploration) ? null : hasSystem(store.exploration) ? (
          // Exploration 5: Load data opens a dialog, so it is a Radiant Button, not a link.
          <Button variant="tertiary" size="small" aria-label={`Load data into ${t.id}`} onClick={(e) => { e.stopPropagation(); store.setDialog({ kind: 'load', table: t.id }); }}>
            Load data
          </Button>
        ) : (
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              store.setDialog({ kind: 'load', table: t.id });
            }}
          >
            Load data
          </Link>
        );
        // Exploration 3: the name stays (designer's ruling). A Radiant Tooltip says it opens
        // instructions, on hover and on keyboard focus (round 2: it read as an action that loads).
        // Designer's feedback, 23 Dec (every exploration): Load data on every row. A CSV table opens the
        // Upload CSV workflow (append or override), a Table DDL table its load instructions; Iceberg is disabled.
        const made = madeOf(t);
        const every = store.exploration !== 'phase1' && (
          <Button
            variant="tertiary"
            size="small"
            disabled={made === 'iceberg'}
            aria-label={`Load data into ${t.id}`}
            onClick={(e) => {
              e.stopPropagation();
              if (made === 'csv') store.go({ kind: 'csv', into: t.id });
              else store.setDialog({ kind: 'load', table: t.id });
            }}
          >
            Load data
          </Button>
        );
        const load = every ? every :
          r2 && loadLink ? (
            <Tooltip content="Opens load instructions">
              <span>{loadLink}</span>
            </Tooltip>
          ) : (
            loadLink
          );
        if (!review) return load;
        // Designer's feedback, 23 Dec (every exploration): no row "…" menu on the tables list; Load data only.
        if (store.exploration !== 'phase1') return load;
        // Core rule: only pipeline tables have DDL.
        const ddlOk = showsDdl(madeOf(t), store.exploration);
        if (fixes) {
          // Exploration 2: the menu opens on the side that has room (FlipMenu). Designer's ruling,
          // 16 Dec: the DDL and Alter left the AgentDB properties tab and live here. Look first
          // (open, properties, DDL, loads), then change, then drop. Copying the DDL is in View DDL.
          const editable = !t.iceberg;
          // Exploration 3 (designer's rulings on reviewing it): no Open table or AgentDB properties,
          // because the table's name opens it, and one Alter table for every change.
          const cut = ddlOk ? 0 : 1 + (editable ? (r2 ? 1 : fromTable ? 2 : 1) : 0);
          const count = (r2 ? (editable ? 4 : 2) : (editable ? 4 : 3) + (editable ? (fromTable ? 2 : 1) : 0) + 1) - cut;
          return (
            <span className={styles.rowActions} data-menu={r2 && menuFor === t.id}>
              {load}
              <FlipMenu
                items={count}
                // Exploration 3: the row is marked while its menu is open, and the button stays pressed.
                onOpen={r2 ? () => setMenuFor(t.id) : undefined}
                onClose={r2 ? () => setMenuFor((m) => (m === t.id ? null : m)) : undefined}
                trigger={
                  <Button variant="tertiary" size="small" iconOnly icon="more" active={r2 && menuFor === t.id} aria-label={`More actions for ${t.id}`} title="More actions">
                    More
                  </Button>
                }
              >
                <ActionMenuItemGroup>
                  {!r2 && <ActionMenuItem label="Open table" onClick={() => store.go({ kind: 'table', id: t.id, tab: 'columns' })} />}
                  {!r2 && <ActionMenuItem label="AgentDB properties" onClick={() => store.go({ kind: 'table', id: t.id, tab: 'agentdb' })} />}
                  {ddlOk && <ActionMenuItem label="View DDL" onClick={() => store.setDialog({ kind: 'viewDdl', table: t.id })} />}
                  {editable && <ActionMenuItem label="View loads" onClick={() => store.go({ kind: 'agentdb', tab: 'loads', loadsTable: t.id })} />}
                </ActionMenuItemGroup>
                {editable && ddlOk && (
                  <ActionMenuItemGroup>
                    {!fromTable && <ActionMenuItem label="Alter table" onClick={() => store.setDialog({ kind: 'ddl', preset: `ALTER TABLE ${t.id} ADD COLUMN ` })} />}
                    {r2 && <ActionMenuItem label="Alter table" onClick={() => store.setDialog({ kind: 'ddl', table: t.id, start: 'alter' })} />}
                    {fromTable && !r2 && <ActionMenuItem label="Add a column" onClick={() => store.setDialog({ kind: 'ddl', table: t.id, start: 'col' })} />}
                    {fromTable && !r2 && <ActionMenuItem label="Add an index" onClick={() => store.setDialog({ kind: 'ddl', table: t.id, start: 'idx' })} />}
                  </ActionMenuItemGroup>
                )}
                {/* Unified options (designer's ruling, 18 Dec): an Iceberg table is removed in its connection, nowhere else. */}
                {!(t.iceberg && hasUnified(store.exploration)) && (
                <ActionMenuItemGroup>
                  <ActionMenuItem label={t.iceberg ? 'Disconnect table' : 'Drop table'} destructive onClick={() => store.setDialog({ kind: 'ddl', preset: `DROP TABLE ${t.id}`, table: t.id, start: 'drop' })} />
                </ActionMenuItemGroup>
                )}
              </FlipMenu>
            </span>
          );
        }
        // Review, 16 Dec: one link hid everything else a table can do. Load data stays in view; the rest sits in a row menu.
        return (
          <span className={styles.rowActions}>
            {load}
            <ActionMenu
              placement="bottom-end"
              trigger={
                <Button variant="tertiary" size="small" iconOnly icon="more" aria-label={`More actions for ${t.id}`} title="More">
                  More
                </Button>
              }
            >
              <ActionMenuItemGroup>
                <ActionMenuItem label="Open table" onClick={() => store.go({ kind: 'table', id: t.id, tab: 'columns' })} />
                <ActionMenuItem label="AgentDB properties" onClick={() => store.go({ kind: 'table', id: t.id, tab: 'agentdb' })} />
                <ActionMenuItem label="View loads" onClick={() => store.go({ kind: 'agentdb', tab: 'loads', loadsTable: t.id })} />
              </ActionMenuItemGroup>
              {ddlOk && (
              <ActionMenuItemGroup>
                <ActionMenuItem
                  label="Copy DDL"
                  onClick={() => {
                    copyText(ddlOf(t));
                    store.say('Copied');
                  }}
                />
                {!t.iceberg && !fromTable && <ActionMenuItem label="Alter table" onClick={() => store.setDialog({ kind: 'ddl', preset: `ALTER TABLE ${t.id} ADD COLUMN ` })} />}
                {!t.iceberg && fromTable && <ActionMenuItem label="Add a column" onClick={() => store.setDialog({ kind: 'ddl', table: t.id, start: 'col' })} />}
                {!t.iceberg && fromTable && <ActionMenuItem label="Add an index" onClick={() => store.setDialog({ kind: 'ddl', table: t.id, start: 'idx' })} />}
              </ActionMenuItemGroup>
              )}
              <ActionMenuItemGroup>
                <ActionMenuItem label="Drop table" destructive onClick={() => store.setDialog({ kind: 'ddl', preset: `DROP TABLE ${t.id}`, table: t.id, start: 'drop' })} />
              </ActionMenuItemGroup>
            </ActionMenu>
          </span>
        );
      },
    },
  ];

  // Exploration only: with no table yet, the four totals and the list give way to the ways to add one.
  // Phase 1 keeps showing the totals and an empty list.
  if (review && store.pageState === 'empty') return <NoTables store={store} />;

  return (
    <Vertical gap={spacing.D}>
      {r2 ? (
        // Designer's feedback, 23 Dec (every exploration): each metric is its own tile.
        <div className={styles.kpis}>
          {(
            [
              ...(hasV2(store.exploration)
                ? // Exploration 10 (blind test, round 3): count and size only what ThoughtSpot stores; caches and lake tables have their own figures.
                  ([
                    ['Tables stored', String(all.filter((t) => !t.iceberg).length), undefined, 'CSV uploads and Table DDL'],
                    ['Table storage', gb < 1 ? '<1' : String(Math.round(gb)), 'GB', undefined],
                    ['Model caches', cacheTotals().gb.toFixed(1), 'GB', `${cacheTotals().models} models`],
                    ['Iceberg tables', String(store.tables.filter((t) => t.iceberg).length), undefined, 'In your lake, not stored'],
                  ] as [string, string, string | undefined, string | undefined][])
                : ([
                    ['Storage', gb < 1 ? '<1' : String(Math.round(gb)), 'GB', undefined],
                    ['Tables', String(all.length), undefined, undefined],
                    ['Queries', u.queries, u.queriesUnit, rangeLabel],
                    ['Data read', u.read, u.readUnit, `By queries, ${rangeLabel.toLowerCase()}`],
                  ] as [string, string, string | undefined, string | undefined][])),
            ] as [string, string, string | undefined, string | undefined][]
          ).map(([label, value, unit, sub]) => (
            <Card key={label} className={styles.kpi}>
              <Typography variant="footnote" color="gray-light" noMargin>
                {label}
              </Typography>
              <Typography variant="page-title" as="div" noMargin>
                {value}
                {unit && (
                  <Typography variant="body-normal" color="gray" as="span" noMargin>
                    {' '}
                    {unit}
                  </Typography>
                )}
              </Typography>
              <Typography variant="footnote" color="gray-light" noMargin>
                {sub ?? '\u00a0'}
              </Typography>
            </Card>
          ))}
        </div>
      ) : (
      <div className={styles.kpiRow}>
        <div className={styles.kpis}>
          <Kpi label="Storage" value={gb < 1 ? '<1' : Math.round(gb)} unit="GB" />
          <Kpi label="Tables" value={all.length} />
          <Kpi label="Queries" value={u.queries} unit={u.queriesUnit} sub={rangeLabel} />
          <Kpi label="Data read" value={u.read} unit={u.readUnit} sub={`By queries, ${rangeLabel.toLowerCase()}`} />
        </div>
        {/* Review, 16 Dec: the range picker is removed. Queries and Data read show the last 24 hours. */}
        {!review && (
          <Select
            size="basic"
            options={RANGES.map((r) => ({ id: r.id, label: r.label }))}
            value={range}
            onChange={(v) => setRange(v as Range)}
            aria-label="Time range for Queries and Data read"
          />
        )}
      </div>
      )}
      <div className={styles.filters}>
        <div className={styles.search}>
          <SearchBar size="md" placeholder="Search tables" value={query} onChange={setQuery} onClear={() => setQuery('')} />
        </div>
        {/* Review, 16 Dec: the count beside the search is removed. The Tables total above already says it. */}
        {!review && (
          <Typography variant="body-normal" color="gray-light" as="span" noMargin>
            {shown.length} {shown.length === 1 ? 'table' : 'tables'}
          </Typography>
        )}
      </div>
      <div className={r2 ? `${styles.tableWrap} ${styles.tableOpen} ${styles.colsFixed} ${styles.colsTables}` : fixes ? `${styles.tableWrap} ${styles.tableOpen}` : styles.tableWrap}>
        <Table
          hoverable
          rowKey="id"
          data={visible as unknown as Record<string, unknown>[]}
          // Exploration 9: no free-text Source label in Storage; it read like a warehouse connection.
          columns={(hasUnified(store.exploration) ? columns.filter((c) => c.key !== 'source') : columns) as unknown as TableColumn<Record<string, unknown>>[]}
          emptyMessage="No tables match."
        />
      </div>
      {paged && <ListFoot page={onPage} total={shown.length} onPage={setPage} />}
    </Vertical>
  );
};

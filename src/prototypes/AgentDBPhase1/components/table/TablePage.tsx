import React, { useState } from 'react';
import { ActionMenu, ActionMenuItem, Alert, ActionMenuItemGroup, Breadcrumb, Button, Link, NoData, Select, Table, Tabs, Toggle, Typography, Vertical } from '@/components';
import { ddlOptionOf, hasDataView, hasFixes, hasNoPropsTab, hasOneGrid, hasReview, hasRound2, hasUnified, hasV2 } from '../../explorations';
import { agoStamp } from '../../lib/format';
import { livesIn, madeOf } from '../../data/tables';
import { ColName, semColumns, semReason, useNewCols, useSemantic } from './semantic';
import { isPointer } from '../../data/tables';
import type { TableColumn } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store, TableTab } from '../../store';
import type { AgentTable, Col } from '../../types';
import { AgentDBProperties } from './AgentDBProperties';
import { AGGS, defRole, depRows, tsType, type Role } from './columns';
import shared from '../shared.module.css';
import css from './table.module.css';

/** Exploration 7: the kind of table, above its name. */
const KIND_LABEL: Record<string, string> = { warehouse: 'Warehouse table', lake: 'Iceberg table', csv: 'CSV table', ddl: 'Table DDL', mcp: 'Table DDL' };

const TABS: { id: TableTab; label: string }[] = [
  { id: 'columns', label: 'Columns' },
  { id: 'joins', label: 'Joins' },
  { id: 'samples', label: 'Data samples' },
  { id: 'dependents', label: 'Dependents' },
  { id: 'agentdb', label: 'AgentDB properties' },
];

/** What the person changed on the Columns grid: column type and aggregation, per column. */
type Edits = Record<string, { role?: Role; agg?: string }>;

const asRows = <T,>(rows: T[]) => rows as unknown as Record<string, unknown>[];
const asCols = <T,>(cols: TableColumn<T>[]) => cols as unknown as TableColumn<Record<string, unknown>>[];

const ColumnsGrid: React.FC<{
  store: Store;
  table: AgentTable;
  edits: Edits;
  setEdits: (change: (e: Edits) => Edits) => void;
}> = ({ store, table, edits, setEdits }) => {
  const fixes = hasFixes(store.exploration);
  const r2 = hasRound2(store.exploration);
  // Exploration 3: each column has a width and each menu fills its cell, so the two columns of
  // menus have straight edges (round 2: SUM was narrower than NONE).
  const wide = (px: number): string | undefined => (r2 ? `${px}px` : undefined);
  // Exploration 5: the grid is the logical table view, so Add a column is not here. Exploration 6:
  // the grid carries what AgentDB adds (SQL type, semantic search, Add a column), with no separate tab.
  // Exploration 7 (designer's ruling, 18 Dec): semantic search stays out of sight on tables
  // ThoughtSpot doesn't hold (warehouse, Iceberg). No column, no message.
  const oneGrid = hasOneGrid(store.exploration) && !(hasUnified(store.exploration) && livesIn(table) === 'warehouse');
  const icebergOk = hasUnified(store.exploration);
  const sem = useSemantic(store, table);
  const added = useNewCols(store, table);
  const roleOf = (c: Col): Role => edits[c.name]?.role ?? defRole(c.name, c.type);
  const aggOf = (c: Col): string => edits[c.name]?.agg ?? (roleOf(c) === 'Measure' ? 'SUM' : 'NONE');

  const columns: TableColumn<Col>[] = [
    // Exploration 10 (blind test, round 3): the name column has its own width, so its header and the hover hint no longer overlap it.
    oneGrid ? { key: 'name', label: 'Column name', width: hasV2(store.exploration) ? '200px' : undefined, render: (_v, c) => <ColName name={c.name} isNew={added.includes(c.name)} /> } : { key: 'name', label: 'Column name' },
    {
      key: 'description',
      label: 'Description',
      width: wide(180),
      render: () => (
        // Exploration 3: the hint shows on the row being pointed at, not on every row at once.
        <Typography variant="body-normal" color="gray-light" as="span" noMargin className={r2 ? css.descHint : undefined}>
          Click to edit
        </Typography>
      ),
    },
    { key: 'type', label: 'Data type', width: wide(124), render: (_v, c) => tsType(c.type) },
    // Exploration 2: the type as the table's DDL declares it, beside the ThoughtSpot type, so a
    // column added as DOUBLE or VARCHAR(40) can be recognised (blind test, round 1: four naming schemes).
    ...(fixes ? [{ key: 'sql', label: 'SQL type', width: wide(148), render: (_v: unknown, c: Col) => c.type } as TableColumn<Col>] : []),
    {
      key: 'role',
      label: 'Column type',
      width: wide(164),
      render: (_v, c) => (
        <Select
          size="small"
          fullWidth={r2}
          aria-label={`Column type of ${c.name}`}
          options={[
            { id: 'Attribute', label: 'Attribute' },
            { id: 'Measure', label: 'Measure' },
          ]}
          value={roleOf(c)}
          onChange={(v) => {
            // Changing the column type puts the aggregation back to its default.
            setEdits((e) => ({ ...e, [c.name]: { role: v as Role } }));
            store.say(`${c.name} is now ${v === 'Measure' ? 'a measure' : 'an attribute'} in ThoughtSpot`);
          }}
        />
      ),
    },
    {
      key: 'additive',
      label: 'Additive',
      width: wide(120),
      render: (_v, c) => {
        const measure = roleOf(c) === 'Measure';
        // Shown as it is today. It follows the column type and is not changed here.
        return <Toggle label={measure ? 'Yes' : 'No'} labelPosition="left" checked={measure} onChange={() => undefined} />;
      },
    },
    {
      key: 'agg',
      label: 'Aggregation',
      width: wide(196),
      render: (_v, c) => (
        <Select
          size="small"
          fullWidth={r2}
          aria-label={`Aggregation of ${c.name}`}
          options={AGGS.map((a) => ({ id: a, label: a }))}
          value={aggOf(c)}
          onChange={(v) => setEdits((e) => ({ ...e, [c.name]: { ...e[c.name], agg: v } }))}
        />
      ),
    },
    ...(oneGrid ? semColumns(table, sem, icebergOk) : []),
  ];
  const reason = oneGrid ? semReason(table, icebergOk) : null;


  // Exploration 3: the count and "Add a column" sit above the grid, so the button is on screen
  // however many columns the table has (round 2: it was under the fold on an eight-column table).
  if (r2) {
    return (
      <div className={css.gridStack}>
        <div className={css.gridFootRow}>
          <Typography variant="body-normal" color="gray" noMargin>
            {table.cols.length} {table.cols.length === 1 ? 'column' : 'columns'}
          </Typography>
          {/* Designer's feedback, 23 Dec: no Add a column; structure changes through Alter table only. */}
        </div>
        {reason && <Alert dismissible={false} status="info" variant="page" message={`Semantic search: ${reason}`} />}
        {/* Exploration 10 (blind test, round 3): semantic search is explained once, above its column. Radiant's Table headers take text only. Placeholder words. */}
        {oneGrid && !reason && hasV2(store.exploration) && (
          <Typography variant="footnote" color="gray-light" noMargin>
            Semantic search finds values by meaning, not exact spelling: a search for "refund" also finds "money back". It helps Spotter find the values people ask about.
          </Typography>
        )}
        <div className={`${shared.tableWrap} ${shared.colsFixed} ${hasV2(store.exploration) ? shared.colsGridWide : shared.colsGrid}`}>
          <Table bordered rowKey="name" data={asRows(table.cols)} columns={asCols(columns)} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className={shared.tableWrap}>
        <Table bordered rowKey="name" data={asRows(table.cols)} columns={asCols(columns)} />
      </div>
      {fixes ? (
        // Exploration 2: the line counts what the grid lists (columns), not "rows" under a table
        // of millions of rows, and a column can be added from here.
        <div className={`${css.gridFoot} ${css.gridFootRow}`}>
          <Typography variant="body-normal" color="gray" noMargin>
            {table.cols.length} {table.cols.length === 1 ? 'column' : 'columns'}
          </Typography>
          {!isPointer(table) && (
            <Button
              variant="secondary"
              size="small"
              icon="plus"
              onClick={() => store.setDialog(ddlOptionOf(store) === 'd' ? { kind: 'ddl', table: table.id, start: 'col' } : { kind: 'ddl', preset: `ALTER TABLE ${table.id} ADD COLUMN ` })}
            >
              Add a column
            </Button>
          )}
        </div>
      ) : (
      <div className={css.gridFoot}>
        <Typography variant="body-normal" color="base" noMargin>
          Table has {table.cols.length} rows
        </Typography>
      </div>
      )}
    </div>
  );
};

type ModelRow = { key: string; model: string; columns: string };

/**
 * Exploration 2: Dependents, one row per model (blind test, round 1, task 2: the same model was
 * listed once per column, and "Table has 24 rows" sat under it). A line on top says what a
 * dependent is and why it matters here.
 */
const DependentsByModel: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
  const by = new Map<string, string[]>();
  depRows(table).forEach((r) => by.set(r.model, [...(by.get(r.model) ?? []), r.column]));
  const rows: ModelRow[] = Array.from(by, ([model, cols]) => ({ key: model, model, columns: cols.join(', ') }));
  const r2 = hasRound2(store.exploration);
  const columns: TableColumn<ModelRow>[] = [
    {
      key: 'model',
      label: 'Model',
      width: r2 ? '260px' : undefined,
      render: (_v, r) => (
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault();
            store.say(`${r.model} opens in Data workspace. Not part of this prototype.`);
          }}
        >
          {r.model}
        </Link>
      ),
    },
    { key: 'columns', label: 'Columns it uses' },
    { key: 'author', label: 'Model author', width: r2 ? '220px' : undefined, render: () => table.author },
  ];
  return (
    <div className={css.deps}>
      <Typography variant="body-normal" color="gray" noMargin>
        {rows.length
          ? `Models built on ${table.id}. While a model uses it, the table cannot be dropped or renamed, and its columns cannot be dropped or changed. Adding a column is allowed.`
          : `No model is built on ${table.id} yet, so it can be changed or dropped freely.`}
      </Typography>
      {rows.length > 0 && (
        <>
          <div className={r2 ? `${shared.tableWrap} ${shared.colsFixed} ${shared.colsDeps} ${css.depsWrap}` : shared.tableWrap}>
            <Table bordered rowKey="key" data={asRows(rows)} columns={asCols(columns)} />
          </div>
          <Typography variant="body-normal" color="gray" noMargin>
            {rows.length} {rows.length === 1 ? 'model' : 'models'}
          </Typography>
        </>
      )}
    </div>
  );
};

type DepRow = { key: string; column: string; model: string };

const DependentsGrid: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
  const rows: DepRow[] = depRows(table).map((r, i) => ({ ...r, key: String(i) }));
  const columns: TableColumn<DepRow>[] = [
    { key: 'column', label: 'Column name' },
    {
      key: 'model',
      label: 'Dependency name',
      render: (_v, r) => (
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault();
            store.say(`${r.model} opens in Data workspace`);
          }}
        >
          {r.model}
        </Link>
      ),
    },
    { key: 'type', label: 'Type', render: () => 'Model' },
    { key: 'author', label: 'Author', render: () => table.author },
  ];
  return (
    <div>
      <div className={shared.tableWrap}>
        <Table bordered rowKey="key" data={asRows(rows)} columns={asCols(columns)} emptyMessage="No rows to show" />
      </div>
      <div className={css.gridFoot}>
        <Typography variant="body-normal" color="base" noMargin>
          Table has {rows.length} rows
        </Typography>
      </div>
    </div>
  );
};

/**
 * The table view is the one in Data workspace today: Columns, Joins, Data samples, Dependents,
 * and the same More menu. AgentDB adds one tab, AgentDB properties.
 */
export const TablePage: React.FC<{ store: Store; id: string; tab: TableTab }> = ({ store, id, tab }) => {
  // Kept per table for as long as the table page is open.
  const [edits, setEdits] = useState<Record<string, Edits>>({});
  const table = store.table(id);
  if (!table) {
    return (
      <div className={shared.page}>
        <NoData title={`${id} no longer exists`} />
      </div>
    );
  }
  // Exploration 7 (designer's ruling, 18 Dec): AgentDB tables (CSV, pipeline, Iceberg) have the
  // AgentDB properties tab, with information and actions by type. A warehouse table has none.
  // Exploration 8 (Unified option B): no AgentDB properties tab on any table.
  const pointerTabs = (hasUnified(store.exploration) && livesIn(table) === 'warehouse') || hasNoPropsTab(store.exploration);
  const shownTab: TableTab = pointerTabs && tab === 'agentdb' ? 'columns' : tab;
  const notHere = () => store.say('Not part of this prototype');
  const fixes = hasFixes(store.exploration);
  const unified = hasUnified(store.exploration);

  return (
    <div className={shared.page}>
      <Vertical gap={spacing.D}>
        {hasReview(store.exploration) && (
          // 23 Dec (Radiant check): the way back is a Radiant Breadcrumb, not a link with a glyph.
          <Breadcrumb
            items={[{ label: unified ? 'Data objects' : 'AgentDB', onClick: () => store.go(unified ? { kind: 'objects' } : { kind: 'agentdb', tab: 'tables' }) }, { label: table.id }]}
            showCurrent={false}
          />
        )}
        <div className={css.header}>
          <div className={css.titles}>
            {/* Exploration 7: the line above the name says what kind of table this is. 23 Dec: no "System table" label elsewhere (designer). */}
            {(unified || store.exploration === 'phase1') && (
              <Typography variant="overline" color="gray-light" noMargin>
                {unified ? KIND_LABEL[livesIn(table) === 'thoughtspot' ? madeOf(table) : livesIn(table)] ?? 'Table' : 'System table'}
              </Typography>
            )}
            <Typography variant="page-title" as="h1" noMargin>
              {table.id}
            </Typography>
            {/* Exploration 10 (blind test, round 3): a stored table says its rows and when it was updated, with the way to its data view. */}
            {hasV2(store.exploration) && livesIn(table) === 'thoughtspot' && (
              <Typography variant="body-normal" color="gray" noMargin>
                {table.rows} rows · {table.loaded ? `Updated ${agoStamp(table.loaded)}` : 'Not loaded yet'} ·{' '}
                <Link
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    // Exploration 11 and 12 have no data view: the link opens this table's loads in Storage.
                    store.go(hasDataView(store.exploration) ? { kind: 'storageTable', id: table.id } : { kind: 'agentdb', tab: 'loads', loadsTable: table.id });
                  }}
                >
                  {hasDataView(store.exploration) ? 'View in Storage' : 'View loads in Storage'}
                </Link>
              </Typography>
            )}
          </div>
          <ActionMenu
            placement="bottom-end"
            trigger={
              <Button variant="tertiary" iconOnly icon="more" aria-label="More" title="More">
                More
              </Button>
            }
          >
            <ActionMenuItemGroup>
              <ActionMenuItem label="Share" onClick={notHere} />
              <ActionMenuItem label="Add to Collection" onClick={notHere} />
            </ActionMenuItemGroup>
            <ActionMenuItemGroup>
              <ActionMenuItem label="TML" onClick={notHere} />
            </ActionMenuItemGroup>
            {/* Designer's feedback, 23 Dec (every exploration): this is the product's own menu. No AgentDB actions here;
                they live in the AgentDB properties tab or the Tables list. */}
          </ActionMenu>
        </div>
        <Tabs tabs={pointerTabs ? TABS.filter((t) => t.id !== 'agentdb') : TABS} activeTab={shownTab} onTabChange={(t) => store.go({ kind: 'table', id, tab: t as TableTab })} />
      </Vertical>

      {shownTab === 'columns' && (
        <ColumnsGrid
          store={store}
          table={table}
          edits={edits[id] ?? {}}
          setEdits={(change) => setEdits((all) => ({ ...all, [id]: change(all[id] ?? {}) }))}
        />
      )}
      {tab === 'dependents' && (fixes ? <DependentsByModel store={store} table={table} /> : <DependentsGrid store={store} table={table} />)}
      {shownTab === 'agentdb' && <AgentDBProperties key={id} store={store} table={table} />}
      {(tab === 'joins' || tab === 'samples') && (
        // 23 Dec (Radiant check): the placeholder is Radiant's NoData, not a plain line.
        <NoData title={tab === 'joins' ? 'Joins' : 'Data samples'} description="This tab is as it is in ThoughtSpot today. Not part of this prototype." />
      )}
    </div>
  );
};

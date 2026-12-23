import React, { useRef, useState } from 'react';
import { ActionMenu, ActionMenuItem, ActionMenuItemGroup, Alert, Button, Checkbox, Link, Table, Typography } from '@/components';
import type { TableColumn } from '@/components';
import type { Store } from '../../store';
import type { AgentTable, Col, Semantic } from '../../types';
import { ddlOf, MADE_LABEL, madeOf } from '../../data/tables';
import { isTextType, parseRows, SEM_MAX } from '../../lib/format';
import { Code, CodeBlock, Fact, Status, StatusText, copyText } from '../bits';
import { hasFixes, hasOneGrid, hasRound2, hasSystem, hasUnified, showsDdl } from '../../explorations';
import { ColName, SEM_INTRO, semColumns, semReason, useNewCols, useSemantic } from './semantic';
import { tsType } from './columns';
import shared from '../shared.module.css';
import css from './table.module.css';

/** How long an index takes to build in the prototype. */
const BUILD_MS = 4000;

const INTRO =
  'Finds values by meaning, not exact spelling. A search for "refund" also finds "money back". Turn it on for the text columns people search by.';
/** Exploration 3: which columns make sense (blind test, round 2: campaign_id was offered with no guidance). */
const WHICH = ' Names and descriptions are good choices. IDs and codes are not.';

/**
 * Semantic search is set per text column, by hand, and only on tables up to SEM_MAX rows:
 * building the index is expensive. Never automatic.
 */
/**
 * Exploration 2: where semantic search takes effect. The spec only goes as far as "the benefit
 * shows in Spotter" (section 11, question 10, still open), so this says that and no more.
 */
const WHERE = 'It takes effect in Spotter, when a question uses a value from these columns.';

const SemanticSearch: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
  const [picked, setPicked] = useState<string[]>([]);
  const fixes = hasFixes(store.exploration);
  const r2 = hasRound2(store.exploration);
  // The build finishes after a delay, even if the person has left the page by then.
  const latest = useRef(store);
  latest.current = store;

  const id = table.id;
  const text = table.cols.filter((c) => isTextType(c.type));
  const free = text.filter((c) => !c.semantic);
  const pick = picked.filter((n) => free.some((c) => c.name === n));

  const intro = (
    <div className={css.semIntro}>
      <Typography variant="body-normal" color="gray" noMargin>
        {INTRO}
        {r2 ? WHICH : ''}
        {fixes ? ` ${WHERE}` : ''}
      </Typography>
    </div>
  );

  if (table.iceberg) {
    return (
      <>
        {intro}
        <div className={css.semBox}>
          <Alert dismissible={false} status="info" variant="section-multiline" message="Not available for Iceberg tables. They are queried in place." />
        </div>
      </>
    );
  }
  if (parseRows(table.rows) > SEM_MAX) {
    return (
      <>
        {intro}
        <div className={css.semBox}>
          <Alert
dismissible={false}
            status="info"
            variant="section-multiline"
            message={`This table is too big for semantic search. ${id} has ${table.rows} rows. The limit is 1 million rows.`}
          />
        </div>
      </>
    );
  }
  if (!text.length) {
    return (
      <>
        {intro}
        <div className={css.semBox}>
          <Typography variant="footnote" color="gray-light" noMargin>
            {id} has no text columns.
          </Typography>
        </div>
      </>
    );
  }

  const setSemantic = (names: string[], from: Semantic | null, to: Semantic) =>
    store.setTables((prev) =>
      prev.map((t) =>
        t.id !== id
          ? t
          : { ...t, cols: t.cols.map((c) => (names.includes(c.name) && (from === null || c.semantic === from) ? { ...c, semantic: to } : c)) },
      ),
    );

  const turnOn = (only?: string) => {
    const names = only ? [only] : pick.slice();
    if (!names.length) return;
    setSemantic(names, '', 'building');
    setPicked([]);
    store.say(fixes ? `Building the index for ${names.length === 1 ? names[0] : `${names.length} columns`}. You can leave this page.` : `Building the index for ${names.length === 1 ? names[0] : `${names.length} columns`}`);
    window.setTimeout(() => {
      const now = latest.current.tables.find((t) => t.id === id);
      const done = now ? now.cols.filter((c) => names.includes(c.name) && c.semantic === 'building').map((c) => c.name) : [];
      if (!done.length) return;
      setSemantic(done, 'building', 'on');
      latest.current.say(`Semantic search is on for ${done.length === 1 ? `${id}.${done[0]}` : `${done.length} columns of ${id}`}`, { type: 'success' });
    }, BUILD_MS);
  };

  const turnOff = (name: string) => {
    setSemantic([name], null, '');
    store.say(`Semantic search turned off for ${name}`, { type: 'success' });
  };

  const columns: TableColumn<Col>[] = [
    {
      key: 'pick',
      label: '',
      width: '40px',
      render: (_v, c) =>
        c.semantic ? (
          // Exploration 2: a column that is on keeps its box, ticked and locked, so the first cell is never empty.
          fixes ? <Checkbox label={`${c.name} is on`} showLabel={false} checked disabled onChange={() => undefined} /> : null
        ) : (
          <Checkbox
            label={`Pick ${c.name}`}
            showLabel={false}
            checked={pick.includes(c.name)}
            onChange={(on) => setPicked(on ? pick.concat(c.name) : pick.filter((n) => n !== c.name))}
          />
        ),
    },
    // Exploration 2: the columns keep their widths, so nothing shifts when a status changes, and the
    // type is the SQL type, as in the table's DDL (this is an AgentDB screen).
    { key: 'name', label: 'Column name', width: fixes ? '32%' : undefined },
    { key: 'type', label: fixes ? 'SQL type' : 'Data type', width: fixes ? '24%' : undefined, render: (_v, c) => (fixes ? c.type : tsType(c.type)) },
    {
      key: 'semantic',
      label: 'Semantic search',
      render: (_v, c) => (
        <span className={css.semState}>
          {fixes ? (
            <span className={css.semStatus}>
              {c.semantic === 'building' ? <Status tone="info" icon="clock" label="Building index" /> : c.semantic ? <Status tone="success" label="On" /> : <Status tone="neutral" icon="cross-circle" label="Off" quiet />}
            </span>
          ) : (
          <StatusText status={c.semantic === 'building' ? 'Building index' : c.semantic ? 'On' : 'Off'} />
          )}
          {c.semantic && (
            <Link
              href="#"
              onClick={(e) => {
                e.preventDefault();
                turnOff(c.name);
              }}
            >
              Turn off
            </Link>
          )}
        </span>
      ),
    },
  ];

  // Exploration 3 (blind test, round 2, task 6). Each row has its own action, Turn on or Turn off,
  // in place of a tick box and one button under the grid: the box of a column that was on stayed
  // ticked and greyed, and looked stuck. The columns keep their widths while a status changes.
  if (r2) {
    const rowColumns: TableColumn<Col>[] = [
      { key: 'name', label: 'Column name' },
      { key: 'type', label: 'SQL type', width: '220px', render: (_v, c) => c.type },
      {
        key: 'semantic',
        label: 'Semantic search',
        width: '220px',
        render: (_v, c) => (c.semantic === 'building' ? <Status tone="info" icon="clock" label="Building index" /> : c.semantic ? <Status tone="success" label="On" /> : <Status tone="neutral" icon="cross-circle" label="Off" quiet />),
      },
      {
        key: 'act',
        label: '',
        align: 'right',
        width: '148px',
        render: (_v, c) => (
          <span className={css.semAction}>
            {c.semantic ? (
              <Button variant="tertiary" size="small" aria-label={`Turn off semantic search for ${c.name}`} onClick={() => turnOff(c.name)}>
                Turn off
              </Button>
            ) : (
              <Button variant="secondary" size="small" aria-label={`Turn on semantic search for ${c.name}`} onClick={() => turnOn(c.name)}>
                Turn on
              </Button>
            )}
          </span>
        ),
      },
    ];
    return (
      <>
        {intro}
        <div className={`${css.semBox} ${shared.tableWrap} ${shared.colsFixed} ${shared.colsSem}`}>
          <Table bordered rowKey="name" data={text as unknown as Record<string, unknown>[]} columns={rowColumns as unknown as TableColumn<Record<string, unknown>>[]} />
        </div>
        <div className={css.semAct}>
          <Typography variant="footnote" color="gray-light" as="span" noMargin>
            Building an index takes a while. You can leave the page while it builds. A message at the foot of the window says when it is on.
          </Typography>
        </div>
      </>
    );
  }

  return (
    <>
      {intro}
      <div className={`${css.semBox} ${shared.tableWrap}`}>
        <Table
          bordered
          rowKey="name"
          data={text as unknown as Record<string, unknown>[]}
          columns={columns as unknown as TableColumn<Record<string, unknown>>[]}
        />
      </div>
      {free.length > 0 && (
        <div className={css.semAct}>
          <Button variant="primary" disabled={!pick.length} onClick={() => turnOn()}>
            {pick.length > 1 ? `Turn on for ${pick.length} columns` : 'Turn on'}
          </Button>
          <Typography variant="footnote" color="gray-light" as="span" noMargin>
            {fixes ? 'Pick one or more columns. Building the index takes a while. You can leave the page while it builds.' : 'Pick one or more columns.'}
          </Typography>
        </div>
      )}
    </>
  );
};

/**
 * AgentDB properties: what the table is in AgentDB (kept short), its DDL (closed until asked for,
 * with Copy and Alter), and semantic search.
 */
export const AgentDBProperties: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) =>
  hasSystem(store.exploration) ? <PropsWithDdl store={store} table={table} /> : <PropsUpToX4 store={store} table={table} />;

/**
 * Exploration 5 (designer's rulings, 17 Dec): AgentDB properties is the AgentDB view of a table.
 * Its columns with the SQL type and semantic search, Add a column, then the DDL with Copy and Alter
 * table, for changes only DDL can make (keys, partitioning). The Columns grid is the logical table
 * view and is not changed. A column just added keeps a "New" tag here.
 */

/**
 * Exploration 7 (designer's ruling, 18 Dec): the tab's information and actions follow the type.
 * CSV loads again by appending or replacing rows and has no Empty. A pipeline table loads from its
 * pipeline and can be emptied. An Iceberg table changes at its source, through its connection.
 * Structure changes sit with the DDL below. Destructive actions are in the menu.
 */
const UnifiedSection: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
  const made = madeOf(table);
  const id = table.id;
  const conn = table.iceberg ? store.conns.find((c) => c.id === table.iceberg!.connId) : undefined;
  const loadsN = store.loads.filter((l) => l.table === id).length;
  const viewLoads = () => store.go({ kind: 'agentdb', tab: 'loads', loadsTable: id });
  // PRD 4.1: a CSV table is deleted with a plain confirm; a Table DDL table drops in the SQL editor (PM's design).
  const drop = () => store.setDialog(madeOf(store.table(id)!) === 'csv' ? { kind: 'deleteTable', table: id } : { kind: 'ddl', preset: `DROP TABLE ${id}`, table: id, start: 'drop' });
  const facts: [string, React.ReactNode][] =
    made === 'iceberg'
      ? [['Type', 'Iceberg table'], ['Connection', conn?.name ?? '—'], ['Catalog table', table.iceberg?.table ?? '—'], ['Data', 'Queried in place']]
      : made === 'csv'
        ? [['Type', 'CSV table'], ['Created by', table.author], ['Last upload', table.loaded || 'Not loaded yet'], ['Rows', table.rows], ['Size', table.size], ['Uploads', String(loadsN)]]
        : [['Type', 'Table DDL'], ['Created by', table.author], ['Created', table.created || '—'], ['Rows', table.rows], ['Size', table.size], ['Last data load', table.loaded || 'Not loaded yet']];
  return (
    <>
      <div className={css.propHead}>
        <Typography variant="content-label" as="h3" noMargin>
          {made === 'iceberg' ? 'Iceberg table' : made === 'csv' ? 'CSV table' : 'Table DDL'}
        </Typography>
        <div className={css.propHeadActions}>
          {made === 'csv' && (
            <Button variant="secondary" size="small" onClick={() => store.go({ kind: 'csv', into: id })}>
              Load data
            </Button>
          )}
          {/* Designer's feedback, 23 Dec: on this page Load data is only for CSV; a Table DDL table has Alter table here. */}
          {(made === 'ddl' || made === 'mcp') && (
            <Button variant="secondary" size="small" onClick={() => store.setDialog({ kind: 'ddl', table: id, start: 'alter' })}>
              Alter table
            </Button>
          )}
          {made !== 'iceberg' && (
            <Button variant="tertiary" size="small" onClick={viewLoads}>
              View loads
            </Button>
          )}
          {made === 'iceberg' && conn && (
            <Button variant="secondary" size="small" onClick={() => store.go({ kind: 'connection', id: conn.id })}>
              View connection
            </Button>
          )}
          {made !== 'iceberg' && (
          <ActionMenu
            placement="bottom-end"
            trigger={
              <Button variant="tertiary" size="small" iconOnly icon="more" aria-label={`More actions for ${id}`} title="More actions">
                More
              </Button>
            }
          >
            <ActionMenuItemGroup>
              {(made === 'ddl' || made === 'mcp') && <ActionMenuItem label="Empty table" onClick={() => store.setDialog({ kind: 'empty', table: id })} />}
              <ActionMenuItem label={made === 'csv' ? 'Delete table' : 'Drop table'} destructive onClick={drop} />
            </ActionMenuItemGroup>
          </ActionMenu>
          )}
        </div>
      </div>
      {/* Designer's feedback, 23 Dec: no description under the type heading. */}
      <div className={`${shared.facts} ${css.propText}`}>
        {facts.map(([label, value]) => (
          <Fact key={label} label={label}>
            {value}
          </Fact>
        ))}
      </div>
    </>
  );
};

const MadeSection: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
  if (hasUnified(store.exploration)) return <UnifiedSection store={store} table={table} />;
  const made = madeOf(table);
  const conn = table.iceberg ? store.conns.find((c) => c.id === table.iceberg!.connId) : undefined;
  return (
    <>
      <div className={css.propHead}>
        <Typography variant="content-label" as="h3" noMargin>
          {MADE_LABEL[made === 'mcp' ? 'ddl' : made]}
        </Typography>
        <div className={css.propHeadActions}>
        {(made === 'ddl' || made === 'mcp') && (
          <Button variant="secondary" size="small" onClick={() => store.setDialog({ kind: 'ddl', table: table.id, start: 'alter' })}>
            Alter table
          </Button>
        )}
        {made === 'csv' && (
          <Button variant="secondary" size="small" onClick={() => store.go({ kind: 'csv', into: table.id })}>
            Load data
          </Button>
        )}
        {made === 'iceberg' && conn && (
          <Button variant="secondary" size="small" onClick={() => store.go({ kind: 'connection', id: conn.id })}>
            View connection
          </Button>
        )}
        {/* 23 Dec: the row and table menus are gone, so removing a table lives here. Iceberg is removed in its connection. */}
        {made !== 'iceberg' && (
          <ActionMenu
            placement="bottom-end"
            trigger={
              <Button variant="tertiary" size="small" iconOnly icon="more" aria-label={`More actions for ${table.id}`} title="More actions">
                More
              </Button>
            }
          >
            <ActionMenuItemGroup>
              {made !== 'csv' && <ActionMenuItem label="Empty table" onClick={() => store.setDialog({ kind: 'empty', table: table.id })} />}
              <ActionMenuItem
                label={made === 'csv' ? 'Delete table' : 'Drop table'}
                destructive
                onClick={() => store.setDialog(made === 'csv' ? { kind: 'deleteTable', table: table.id } : { kind: 'ddl', preset: `DROP TABLE ${table.id}`, table: table.id, start: 'drop' })}
              />
            </ActionMenuItemGroup>
          </ActionMenu>
        )}
        </div>
      </div>
      <div className={`${shared.facts} ${css.propText}`}>
        <Fact label="Type">{MADE_LABEL[made === 'mcp' ? 'ddl' : made]}</Fact>
        <Fact label="Created by">{table.author}</Fact>
        {table.created && <Fact label="Created">{table.created}</Fact>}
        {made !== 'iceberg' && <Fact label={made === 'csv' ? 'Uploaded' : 'Last data load'}>{table.loaded || 'Not loaded yet'}</Fact>}
      </div>
    </>
  );
};

/**
 * Exploration 7 (designer's ruling, 18 Dec): semantic search is set here too, on the AgentDB
 * properties tab of every AgentDB table (CSV, pipeline, Iceberg). It is the same setting as the
 * Columns grid's dropdown: change it in one and the other shows it.
 */
const SemanticSection: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
  const sem = useSemantic(store, table);
  const reason = semReason(table, true);
  const text = table.cols.filter((c) => isTextType(c.type));
  const cols: TableColumn<Col>[] = [
    { key: 'name', label: 'Column name' },
    { key: 'type', label: 'SQL type', width: '200px', render: (_v, c) => c.type },
    ...semColumns(table, sem, true),
  ];
  return (
    <>
      <div className={css.propHead}>
        <Typography variant="content-label" as="h3" noMargin>
          Semantic search
        </Typography>
      </div>
      <div className={css.propText}>
        <Typography variant="body-normal" color="gray" noMargin>
          {SEM_INTRO}
        </Typography>
      </div>
      {reason ? (
        <div className={css.propText}>
          <Alert dismissible={false} status="info" variant="page" message={reason} />
        </div>
      ) : (
        <div className={`${css.propGrid} ${shared.tableWrap} ${shared.colsFixed} ${shared.colsSem}`}>
          <Table bordered rowKey="name" data={text as unknown as Record<string, unknown>[]} columns={cols as unknown as TableColumn<Record<string, unknown>>[]} />
        </div>
      )}
    </>
  );
};

const PropsWithDdl: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
  // Exploration 6: the columns are in the Columns grid, so this tab is how the table was made and its DDL.
  const columnsHere = !hasOneGrid(store.exploration);
  const sem = useSemantic(store, table);
  const added = useNewCols(store, table);
  const reason = semReason(table);
  const cols: TableColumn<Col>[] = [
    { key: 'name', label: 'Column name', render: (_v, c) => <ColName name={c.name} isNew={added.includes(c.name)} /> },
    { key: 'type', label: 'SQL type', width: '200px', render: (_v, c) => c.type },
    ...semColumns(table, sem),
  ];
  return (
    <div className={`${css.props} ${css.propsFull}`}>
      <MadeSection store={store} table={table} />
      {hasUnified(store.exploration) && <SemanticSection store={store} table={table} />}
      {columnsHere && (
      <>
      <div className={css.propHead}>
        <Typography variant="content-label" as="h3" noMargin>
          Columns
        </Typography>
        {/* Designer's feedback, 23 Dec: no Add a column; a Table DDL table changes through Alter table only. */}
      </div>
      {reason && (
        <div className={css.propText}>
          <Alert dismissible={false} status="info" variant="page" message={reason} />
        </div>
      )}
      <div className={`${css.propGrid} ${shared.tableWrap} ${shared.colsFixed} ${shared.colsSem}`}>
        <Table bordered rowKey="name" data={table.cols as unknown as Record<string, unknown>[]} columns={cols as unknown as TableColumn<Record<string, unknown>>[]} />
      </div>
      </>
      )}

      {/* Core rule (designer's ruling 18 Dec, every exploration): only pipeline tables have DDL. */}
      {showsDdl(madeOf(table), store.exploration) && (
      <>
      <div className={css.propHead}>
        <Typography variant="content-label" as="h3" noMargin>
          DDL
        </Typography>
      </div>
      <div className={css.propGrid}>
        <CodeBlock sql wrap what="the DDL" onCopied={() => store.say('Copied', { type: 'success' })}>
          {ddlOf(table)}
        </CodeBlock>
      </div>
      </>
      )}
    </div>
  );
};

/** AgentDB properties up to Exploration 4. */
const PropsUpToX4: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
  const [ddlOpen, setDdlOpen] = useState(false);
  const id = table.id;
  const conn = table.iceberg ? store.conns.find((c) => c.id === table.iceberg!.connId) : undefined;
  const ddl = ddlOf(table);
  const hasLoads = store.loads.some((l) => l.table === id);
  const fixes = hasFixes(store.exploration);
  // Exploration 2 (designer's ruling, 16 Dec): this tab is about semantic search only. The facts
  // are columns of the Tables list, and the DDL, Alter and loads open from the table's menu there.
  if (fixes) {
    return (
      <div className={hasRound2(store.exploration) ? `${css.props} ${css.propsFull}` : css.props}>
        <div className={css.semOnly}>
          <Typography variant="content-label" as="h3" noMargin>
            Semantic search
          </Typography>
        </div>
        <SemanticSearch store={store} table={table} />
      </div>
    );
  }

  return (
    <div className={css.props}>
      <div className={shared.facts}>
        <Fact label="Source">
          {table.source}
          {conn ? `, ${conn.name}` : ''}
        </Fact>
        {table.iceberg?.table && <Fact label="Iceberg table">{table.iceberg.table}</Fact>}
        <Fact label="Rows">{table.rows}</Fact>
        <Fact label="Size">{table.size}</Fact>
        <Fact label="Table modified">{table.modified}</Fact>
        {!table.iceberg && table.loaded !== '' && (
          <Fact label="Last data load">
            {hasLoads ? (
              <Link
                href="#"
                title={`See the loads of ${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  store.go({ kind: 'agentdb', tab: 'loads', loadsTable: id });
                }}
              >
                {table.loaded}
              </Link>
            ) : (
              table.loaded
            )}
          </Fact>
        )}
      </div>

      {showsDdl(madeOf(table), store.exploration) && (
      <>
      <div className={css.section}>
        <div className={css.sectionGrow}>
          <Button
            variant="tertiary"
            icon={ddlOpen ? 'chevron-down' : 'chevron-right'}
            aria-expanded={ddlOpen}
            onClick={() => setDdlOpen((o) => !o)}
          >
            DDL
          </Button>
        </div>
        <Button
          variant="secondary"
          size="small"
          icon="copy"
          onClick={() => {
            copyText(ddl);
            store.say('Copied');
          }}
        >
          Copy
        </Button>
        {!table.iceberg && (
          <Button variant="secondary" size="small" onClick={() => store.setDialog({ kind: 'ddl', preset: `ALTER TABLE ${id} ADD COLUMN ` })}>
            Alter
          </Button>
        )}
      </div>
      {ddlOpen && (
        <div className={css.ddl}>
          <Code sql>{ddl}</Code>
        </div>
      )}
      </>
      )}

      <div className={css.section}>
        <Typography variant="content-label" as="h3" noMargin>
          Semantic search
        </Typography>
      </div>
      <SemanticSearch store={store} table={table} />
    </div>
  );
};

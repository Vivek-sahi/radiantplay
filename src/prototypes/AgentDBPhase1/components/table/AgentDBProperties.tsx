import React, { useRef, useState } from 'react';
import { Alert, Button, Checkbox, Link, Table, Typography } from '@/components';
import type { TableColumn } from '@/components';
import type { Store } from '../../store';
import type { AgentTable, Col, Semantic } from '../../types';
import { ddlOf } from '../../data/tables';
import { isTextType, parseRows, SEM_MAX } from '../../lib/format';
import { Code, Fact, Status, StatusText, copyText } from '../bits';
import { hasFixes, hasRound2 } from '../../explorations';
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
      { key: 'type', label: 'SQL type', width: '220px', render: (_v, c) => <span className={shared.mono}>{c.type}</span> },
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
export const AgentDBProperties: React.FC<{ store: Store; table: AgentTable }> = ({ store, table }) => {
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

      <div className={css.section}>
        <Typography variant="content-label" as="h3" noMargin>
          Semantic search
        </Typography>
      </div>
      <SemanticSearch store={store} table={table} />
    </div>
  );
};

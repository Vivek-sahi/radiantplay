// Exploration 9, Unified option C (designer's asks, 18 Dec): a table opened from the Storage page,
// shown as data for the person who runs it. CSV and Table DDL share one layout: one main action,
// the logical table one button away, the rest in "…", a strip with the last data load, its status,
// rows and size. A Table DDL table adds its load address and DDL. An Iceberg table has only a
// line saying where it comes from. MCP is a way of working, not a type: an agent-made table is
// Table DDL. Words are placeholders for the designer's copy.
import React from 'react';
import { ActionMenu, ActionMenuItem, ActionMenuItemGroup, Button, Card, Link, NoData, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import { hasV2 } from '../../explorations';
import { ddlOf, madeOf } from '../../data/tables';
import { ago, DB, friendly, HOST, NOW } from '../../lib/format';
import { CodeBlock, CopyButton, exactAt, Fact, Hint, StatusText } from '../bits';
import shared from '../shared.module.css';
import css from '../table/table.module.css';

/** One cell of the strip: a small label over its value. */
const Cell: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className={shared.total}>
    <Typography variant="footnote" color="gray-light" noMargin>
      {label}
    </Typography>
    {children}
  </div>
);

export const StorageTablePage: React.FC<{ store: Store; id: string }> = ({ store, id }) => {
  const table = store.table(id);
  const back = (
    <Link
      href="#"
      onClick={(e) => {
        e.preventDefault();
        store.go({ kind: 'agentdb', tab: 'tables', stay: true });
      }}
    >
      ‹ Storage
    </Link>
  );
  if (!table || table.warehouse) {
    return (
      <div className={shared.page}>
        <Vertical gap={spacing.D}>
          {back}
          <NoData title={id} description="This table isn't in Storage." />
        </Vertical>
      </div>
    );
  }

  const made = madeOf(table);
  const csv = made === 'csv';
  const iceberg = made === 'iceberg';
  const conn = table.iceberg ? store.conns.find((c) => c.id === table.iceberg!.connId) : undefined;
  const loads = store.loads.filter((l) => l.table === id).sort((a, b) => a.age - b.age);
  const last = loads[0];
  const openLogical = () => store.go({ kind: 'table', id, tab: 'columns' });
  // PRD 4.1: a CSV table is deleted with a plain confirm; a Table DDL table drops in the SQL editor (PM's design).
  const drop = () => store.setDialog(madeOf(store.table(id)!) === 'csv' ? { kind: 'deleteTable', table: id } : { kind: 'ddl', preset: `DROP TABLE ${id}`, table: id, start: 'drop' });

  return (
    <div className={shared.page}>
      <Vertical gap={spacing.D}>
        {back}
        <div className={css.header}>
          <div className={css.titles}>
            <Typography variant="overline" color="gray-light" noMargin>
              {csv ? 'CSV table' : iceberg ? 'Iceberg table' : 'Table DDL'}
            </Typography>
            <Typography variant="page-title" as="h1" noMargin>
              {id}
            </Typography>
            {iceberg && (
              <Typography variant="body-normal" color="gray" noMargin>
                Queried in place from {conn?.name ?? 'its Iceberg connection'} · {table.iceberg?.table}
              </Typography>
            )}
          </div>
          <div className={css.propHeadActions}>
            {csv && (
              <Button variant="primary" size="small" onClick={() => store.go({ kind: 'csv', into: id })}>
                Upload CSV
              </Button>
            )}
            {!csv && !iceberg && (
              <Button variant="primary" size="small" onClick={() => store.setDialog({ kind: 'load', table: id })}>
                Load data
              </Button>
            )}
            {iceberg && conn && (
              <Button variant="primary" size="small" onClick={() => store.go({ kind: 'connection', id: conn.id })}>
                View connection
              </Button>
            )}
            <Button variant="secondary" size="small" onClick={openLogical}>
              {hasV2(store.exploration) ? 'Open table' : 'Open logical table'}
            </Button>
            {/* Exploration 10 (blind test, round 3): the table's load history is one click away. */}
            {hasV2(store.exploration) && !iceberg && (
              <Button variant="tertiary" size="small" onClick={() => store.go({ kind: 'agentdb', tab: 'loads', loadsTable: id, stay: true })}>
                View load history
              </Button>
            )}
            {!iceberg && (
              <ActionMenu
                placement="bottom-end"
                trigger={
                  <Button variant="tertiary" size="small" iconOnly icon="more" aria-label={`More actions for ${id}`} title="More actions">
                    More
                  </Button>
                }
              >
                {!csv && (
                  <ActionMenuItemGroup>
                    <ActionMenuItem label="Alter table" onClick={() => store.setDialog({ kind: 'ddl', table: id, start: 'alter' })} />
                    <ActionMenuItem label="Empty table" onClick={() => store.setDialog({ kind: 'empty', table: id })} />
                  </ActionMenuItemGroup>
                )}
                <ActionMenuItemGroup>
                  <ActionMenuItem label={csv ? 'Delete table' : 'Drop table'} destructive onClick={drop} />
                </ActionMenuItemGroup>
              </ActionMenu>
            )}
          </div>
        </div>

        {!iceberg && (
          <>
            {/* Designer's ruling, 18 Dec: the last data load and its status lead, as stat cells, not a sentence. */}
            <Card className={shared.totals}>
              <Cell label="Last data load">
                {last ? (
                  <Hint tip={exactAt(last.age)}>
                    <Typography variant="body-large" color="base" as="span" noMargin>
                      {friendly(NOW - last.age * 1000)}
                    </Typography>
                  </Hint>
                ) : (
                  <Typography variant="body-large" color="base" as="span" noMargin>
                    {table.loaded || 'Not loaded yet'}
                  </Typography>
                )}
                <Typography variant="footnote" color="gray-light" noMargin>
                  {last ? ago(last.age) : ' '}
                </Typography>
              </Cell>
              <Cell label="Status">
                {last ? <StatusText status={last.status} fixes /> : <Typography variant="body-large" color="gray" as="span" noMargin>—</Typography>}
                {last?.status === 'Failed' ? (
                  <span className={css.colName}>
                    <Typography variant="footnote" color="gray-light" as="span" noMargin>
                      {last.why.split('. ')[0]}
                    </Typography>
                    <Button variant="tertiary" size="small" onClick={() => store.setDialog({ kind: 'loadDetails', id: last.id })}>
                      View details
                    </Button>
                  </span>
                ) : (
                  <Typography variant="footnote" color="gray-light" noMargin>
                    {' '}
                  </Typography>
                )}
              </Cell>
              <Cell label="Rows">
                <div className={shared.kpiValue}>{table.rows}</div>
              </Cell>
              <Cell label="Size">
                <div className={shared.kpiValue}>{table.size}</div>
              </Cell>
            </Card>

            {/* Designer's ruling, 18 Dec: no loads list here (Storage has its Loads view). A Table DDL
                table shows where loads go and its DDL, together. A CSV table shows the strip only for now. */}
            {!csv && (
              <Vertical gap={spacing.D}>
                <div className={css.propHead}>
                  <Typography variant="content-label" as="h3" noMargin>
                    Load address and DDL
                  </Typography>
                  <Button variant="secondary" size="small" onClick={() => store.setDialog({ kind: 'load', table: id })}>
                    Open load instructions
                  </Button>
                </div>
                <div className={shared.facts}>
                  <Fact label="Load host">
                    <span className={css.colName}>
                      <span className={shared.mono}>{HOST}</span>
                      <CopyButton text={HOST} what="the load host" />
                    </span>
                  </Fact>
                  <Fact label="Load port">8030</Fact>
                  <Fact label="Database">{DB}</Fact>
                  <Fact label="Table">{id}</Fact>
                  <Fact label="Sign-in">ThoughtSpot token</Fact>
                </div>
                <CodeBlock sql wrap what="the DDL" onCopied={() => store.say('Copied', { type: 'success' })}>
                  {ddlOf(table)}
                </CodeBlock>
              </Vertical>
            )}
          </>
        )}
      </Vertical>
    </div>
  );
};

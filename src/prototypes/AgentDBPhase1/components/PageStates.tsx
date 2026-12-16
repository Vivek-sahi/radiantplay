import React from 'react';
import { Button, Card, Icon, Illustration, Link, NoData, Typography } from '@/components';
import type { IconName } from '@/components';
import type { Store } from '../store';
import { hasFixes, hasRound2 } from '../explorations';
import { ADD_WAYS } from './addTable';
import { openIcebergWizard } from './connections/wizardStart';
import styles from './shared.module.css';

/**
 * AgentDB is not turned on for this org (exploration only). The page keeps its title; the three
 * actions and the tabs are left out, because nothing here can be used until an administrator turns it on.
 */
export const NotEnabled: React.FC<{ store: Store }> = ({ store }) =>
  hasFixes(store.exploration) ? (
    // Exploration 2: the same heading style as the "no tables yet" page (blind test, round 1: two
    // empty-page styles), and the text no longer says every table is stored in ThoughtSpot.
    <div className={styles.stateFill}>
      <div className={styles.stateIntro}>
        <Illustration id="no-access" size="lg" />
        <Typography variant="section-label" as="h2" noMargin>
          AgentDB is not turned on for this organization
        </Typography>
        <Typography variant="body-normal" color="gray" noMargin>
          AgentDB keeps tables inside ThoughtSpot, and can query Iceberg tables in place. An administrator can turn it on.
        </Typography>
        {hasRound2(store.exploration) ? (
          // Exploration 3: the page's one action is a Radiant Button, as actions are elsewhere.
          <Button variant="primary" onClick={() => store.say('This would send a request to your administrators. Not part of this prototype.')}>
            Ask an administrator
          </Button>
        ) : (
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault();
            store.say('This would send a request to your administrators. Not part of this prototype.');
          }}
        >
          Ask an administrator
        </Link>
        )}
      </div>
    </div>
  ) : (
  <div className={styles.stateFill}>
    <NoData
      illustration={<Illustration id="no-access" size="lg" />}
      title="AgentDB is not turned on for this organization"
      description="AgentDB stores tables inside ThoughtSpot, where you can share them like any other object. An administrator can turn it on."
      action={
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault();
            store.say('This would send a request to your administrators. Not part of this prototype.');
          }}
        >
          Ask an administrator
        </Link>
      }
    />
  </div>
  );

type Way = { id: string; icon: IconName; title: string; text: string; /** Exploration 2: what clicking does, said on the card. */ go?: string; open: (s: Store) => void };

/** The ways to add a table that the page already has, each with one line on when to use it. */
const WAYS: Way[] = [
  { id: 'ddl', icon: 'table', title: 'Table DDL', text: 'Write a CREATE TABLE statement, then load data into the new table.', open: (s) => s.setDialog({ kind: 'ddl' }) },
  { id: 'csv', icon: 'upload', title: 'Load CSV', text: 'Upload a file of up to 50 MB. Its columns become the table.', open: (s) => s.go({ kind: 'csv' }) },
  { id: 'mcp', icon: 'cord', title: 'Use via MCP', text: 'Create and load tables from an MCP client, such as Claude Code.', open: (s) => s.setDialog({ kind: 'mcp' }) },
  { id: 'iceberg', icon: 'database', title: 'Connect an Iceberg catalog', text: 'Create an Iceberg connection in Connections. Its tables are queried in place.', open: (s) => s.go({ kind: 'connections' }) },
];

/**
 * Exploration 2: the same four ways, plain words first (blind test, round 1: the first card a new
 * visitor met was "Table DDL"). Each card says where it leads, so it reads as something to click.
 * The Iceberg card no longer sits under a sentence saying every table is stored in ThoughtSpot.
 */
const waysFixed = (): Way[] => [
  { id: 'csv', icon: 'upload', title: 'Load CSV', text: 'Upload a file of up to 50 MB. Its columns become the table.', go: 'Choose a file', open: (st) => st.go({ kind: 'csv' }) },
  {
    id: 'ddl',
    icon: 'table',
    title: 'Create table',
    text: 'Write a CREATE TABLE statement. Then load data into it from a pipeline.',
    go: 'Write the statement',
    open: (st) => st.setDialog({ kind: 'ddl' }),
  },
  { id: 'iceberg', icon: 'database', title: 'Connect an Iceberg catalog', text: 'Query Iceberg tables where they are. Nothing is copied into ThoughtSpot.', go: 'Create a connection', open: (st) => openIcebergWizard(st) },
  { id: 'mcp', icon: 'cord', title: 'Load via MCP', text: 'An AI agent, such as Claude Code, creates and loads tables over MCP.', go: 'See the server address', open: (st) => st.setDialog({ kind: 'mcp' }) },
];

/**
 * AgentDB is on, with no table yet (exploration only). In place of four totals that would all read
 * zero and an empty list: what a table here is for, and the four ways to add the first one.
 */
export const NoTables: React.FC<{ store: Store }> = ({ store }) => {
  const fixes = hasFixes(store.exploration);
  return (
  <div className={styles.stateStart}>
    <div className={styles.stateIntro}>
      <Illustration id="no-data" size="md" />
      <Typography variant="section-label" as="h2" noMargin>
        Add your first table
      </Typography>
      <Typography variant="body-normal" color="gray" noMargin>
        {fixes
          ? 'AgentDB keeps tables inside ThoughtSpot, and can also query Iceberg tables in place. Use a table in models and share it like any other object.'
          : 'A table in AgentDB holds its data inside ThoughtSpot. Once it has data, you can use it in models and share it like any other object.'}
      </Typography>
    </div>
    <div className={styles.ways}>
      {(hasRound2(store.exploration) ? ADD_WAYS : fixes ? waysFixed() : WAYS).map((w) => (
        <Card key={w.id} interactive className={fixes ? `${styles.way} ${styles.wayFull}` : styles.way} onClick={() => w.open(store)}>
          <span className={styles.wayIcon} aria-hidden>
            <Icon name={w.icon} size="l" />
          </span>
          <Typography variant="content-label" color="base" noMargin>
            {w.title}
          </Typography>
          <Typography variant="body-normal" color="gray" noMargin>
            {w.text}
          </Typography>
          {w.go && (
            <span className={styles.wayGo}>
              {w.go}
              <Icon name="arrow-right" size="s" aria-hidden />
            </span>
          )}
        </Card>
      ))}
    </div>
  </div>
  );
};

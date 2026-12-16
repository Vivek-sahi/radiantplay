import React from 'react';
import { ActionMenu, Button, Icon, PageHeader, Tabs, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { AgentDBTab, Store } from '../store';
import { hasFixes, hasReview, hasRound2 } from '../explorations';
import { openIcebergWizard } from './connections/wizardStart';
import { NotEnabled } from './PageStates';
import { ADD_WAYS } from './addTable';
import { TablesTab } from './TablesTab';
import { QueriesTab } from './queries/QueriesTab';
import { LoadsTab } from './queries/LoadsTab';
import styles from './shared.module.css';

const TABS: { id: AgentDBTab; label: string }[] = [
  { id: 'tables', label: 'Tables' },
  { id: 'queries', label: 'Queries' },
  { id: 'loads', label: 'Loads' },
];

/**
 * The AgentDB page in the Data workspace: three actions, three tabs.
 * Table DDL is the primary action. There is no Iceberg button: Iceberg is a connection.
 *
 * The exploration designs three states of it (`store.pageState`): not turned on for the org, on
 * with no table yet (see TablesTab), and active. Phase 1 shows the active page in all three.
 */
export const AgentDBPage: React.FC<{ store: Store; tab: AgentDBTab; loadsTable?: string }> = ({ store, tab, loadsTable }) => {
  if (hasReview(store.exploration) && store.pageState === 'disabled') {
    return (
      <div className={styles.page}>
        <PageHeader title="AgentDB" />
        <NotEnabled store={store} />
      </div>
    );
  }
  // Exploration 2 (blind test, round 1). The description no longer says every table is stored in
  // ThoughtSpot, because Iceberg tables are not. Use via MCP reads Load via MCP (designer's ruling, 16 Dec), the
  // primary button says Create table because the dialog now only creates, and Iceberg has a way in
  // from here even when tables exist.
  const fixes = hasFixes(store.exploration);
  const description = 'Tables that ThoughtSpot stores for you, and Iceberg tables it queries in place. Share them like any other object.';
  return (
    <div className={styles.page}>
      <Vertical gap={spacing.D}>
        {hasRound2(store.exploration) ? (
          // Exploration 3 (designer's ruling after round 2): one "Add table" menu in place of the four
          // header buttons. A primary Radiant Button with a caret opens a Radiant ActionMenu of names
          // only (his ruling on reviewing x3: the descriptions were too much text). What each one
          // does is said on the empty page's cards and in the first line of what it opens.
          <div className={styles.head}>
            <PageHeader title="AgentDB" description={description} />
            <div className={styles.headActions}>
              <ActionMenu
                placement="bottom-end"
                trigger={
                  <Button variant="primary" icon="caret-down" iconPosition="trailing">
                    Add table
                  </Button>
                }
              >
                {ADD_WAYS.map((w) => (
                  <ActionMenu.Item key={w.id} label={w.title} icon={<Icon name={w.icon} size="m" />} onClick={() => w.open(store)} />
                ))}
              </ActionMenu>
            </div>
          </div>
        ) : (
        <PageHeader
          title="AgentDB"
          description={fixes ? description : 'Tables stored in ThoughtSpot. Share them like any other object.'}
          actions={
            fixes
              ? [
                  { label: 'Load via MCP', variant: 'secondary', onClick: () => store.setDialog({ kind: 'mcp' }) },
                  { label: 'Connect Iceberg', variant: 'secondary', onClick: () => openIcebergWizard(store) },
                  { label: 'Load CSV', variant: 'secondary', onClick: () => store.go({ kind: 'csv' }) },
                  { label: 'Create table', variant: 'primary', onClick: () => store.setDialog({ kind: 'ddl' }) },
                ]
              : [
                  { label: 'Use via MCP', variant: 'secondary', onClick: () => store.setDialog({ kind: 'mcp' }) },
                  { label: 'Load CSV', variant: 'secondary', onClick: () => store.go({ kind: 'csv' }) },
                  { label: 'Table DDL', variant: 'primary', onClick: () => store.setDialog({ kind: 'ddl' }) },
                ]
          }
        />
        )}
        <Tabs tabs={TABS} activeTab={tab} onTabChange={(id) => store.go({ kind: 'agentdb', tab: id as AgentDBTab })} />
      </Vertical>
      {tab === 'tables' && <TablesTab store={store} />}
      {tab === 'queries' && <QueriesTab store={store} />}
      {tab === 'loads' && <LoadsTab store={store} tableFilter={loadsTable} />}
    </div>
  );
};

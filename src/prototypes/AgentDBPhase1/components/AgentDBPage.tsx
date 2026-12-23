import React from 'react';
import { ActionMenu, Button, Icon, PageHeader, Tabs, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { AgentDBTab, Store } from '../store';
import { hasDataView, hasFixes, hasNoPropsTab, hasReview, hasRound2, hasUnified, hasV2 } from '../explorations';
import { CachedModelsTab, cacheTotals } from './unified/CachedModelsTab';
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
/** Exploration 7: the Storage page's tabs. Tables lists only the tables ThoughtSpot holds. */
const STORAGE_TABS: { id: AgentDBTab; label: string }[] = [
  { id: 'tables', label: 'Tables' },
  { id: 'cached', label: 'Cached models' },
  { id: 'queries', label: 'Queries' },
  { id: 'loads', label: 'Loads' },
];

export const AgentDBPage: React.FC<{ store: Store; tab: AgentDBTab; loadsTable?: string }> = ({ store, tab, loadsTable }) => {
  // Exploration 7, "Unified": no AgentDB page. Storage holds what ThoughtSpot stores: its tables,
  // cached models, and their queries and loads. Data comes in from the + beside "Data workspace".
  if (hasUnified(store.exploration)) {
    return (
      <div className={styles.page}>
        <Vertical gap={spacing.D}>
          <PageHeader title="Storage" description={hasV2(store.exploration) ? 'What ThoughtSpot stores for you: tables from CSV uploads and ETL tools, and cached copies of models. It also lists the Iceberg tables it reads from your lake, which stay there. Tables from your warehouses stay there too.' : hasDataView(store.exploration) ? 'The tables that come in through AgentDB: CSV uploads, Table DDL and Iceberg tables, and cached copies of models. Tables from your warehouses stay there.' : 'The data ThoughtSpot holds for you: tables from CSV uploads and Table DDL, and cached copies of models. Tables from your warehouses and Iceberg stay there.'} />
          {/* Exploration 8 (designer's ruling, 18 Dec): the cached models tab is called Models. */}
          <Tabs tabs={hasNoPropsTab(store.exploration) ? STORAGE_TABS.map((t) => (t.id === 'cached' ? { ...t, label: hasV2(store.exploration) && cacheTotals().failed ? `Models (${cacheTotals().failed} failed)` : 'Models' } : t)) : hasV2(store.exploration) ? STORAGE_TABS.map((t) => (t.id === 'cached' && cacheTotals().failed ? { ...t, label: `Cached models (${cacheTotals().failed} failed)` } : t)) : STORAGE_TABS} activeTab={tab} onTabChange={(id) => store.go({ kind: 'agentdb', tab: id as AgentDBTab, stay: true })} />
        </Vertical>
        {tab === 'tables' && <TablesTab store={store} />}
        {tab === 'cached' && <CachedModelsTab store={store} />}
        {tab === 'queries' && <QueriesTab store={store} />}
        {tab === 'loads' && <LoadsTab store={store} tableFilter={loadsTable} />}
      </div>
    );
  }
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
  return (
    <div className={styles.page}>
      <Vertical gap={spacing.D}>
        {hasRound2(store.exploration) ? (
          // Exploration 3 (designer's ruling after round 2): one "Add table" menu in place of the four
          // header buttons. A primary Radiant Button with a caret opens a Radiant ActionMenu of names
          // only (his ruling on reviewing x3: the descriptions were too much text). What each one
          // does is said on the empty page's cards and in the first line of what it opens.
          <div className={styles.head}>
            {/* Designer's feedback, 23 Dec: no description; no Connect Iceberg in Add table (Iceberg comes in through Connections). */}
            <PageHeader title="AgentDB" />
            <div className={styles.headActions}>
              <ActionMenu
                placement="bottom-end"
                trigger={
                  <Button variant="primary" icon="caret-down" iconPosition="trailing">
                    Add table
                  </Button>
                }
              >
                {ADD_WAYS.filter((w) => w.id !== 'iceberg').map((w) => (
                  <ActionMenu.Item key={w.id} label={w.title} icon={<Icon name={w.icon} size="m" />} onClick={() => w.open(store)} />
                ))}
              </ActionMenu>
            </div>
          </div>
        ) : (
        <PageHeader
          title="AgentDB"
          description={fixes ? undefined : 'Tables stored in ThoughtSpot. Share them like any other object.'}
          actions={
            fixes
              ? [
                  { label: 'Load via MCP', variant: 'secondary', onClick: () => store.setDialog({ kind: 'mcp' }) },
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

import React, { useEffect } from 'react';
import { NoData, Toast } from '@/components';
import { setLock, useStore } from './store';
import type { View } from './store';
import { Shell, NAV_LABELS } from './components/Shell';
import { AgentDBPage } from './components/AgentDBPage';
import { TableDdlModal } from './components/ddl/TableDdlModal';
import { LoadDataModal } from './components/ddl/LoadDataModal';
import { McpModal } from './components/ddl/McpModal';
import { QueryViewModal } from './components/queries/QueryViewModal';
import { ThresholdModal } from './components/queries/ThresholdModal';
import { ProfileModal, ProfilePage } from './components/queries/ProfilePage';
import { TablePage } from './components/table/TablePage';
import { ConnectionsPage } from './components/connections/ConnectionsPage';
import { ConnectionPage } from './components/connections/ConnectionPage';
import { ConnectionWizard } from './components/connections/ConnectionWizard';
import { CsvFlow } from './components/csv/CsvFlow';
import { ControlPanel } from './components/ControlPanel';
import { SCREENS } from './screens';
import { ddlOptionOf, hasFixes, hasNoPropsTab, hasReview, hasRound2, hasUnified } from './explorations';
import { DataObjectsPage } from './components/unified/DataObjectsPage';
import { StorageTablePage } from './components/unified/StorageTablePage';
import { HomePage } from './components/HomePage';
import { INSIGHTS_IDS } from './components/Shell';
import { AddDataMenu } from './components/unified/AddDataMenu';
import { DeleteTable, EmptyTable, LoadCsvIntoTable } from './components/unified/TableDialogs';
import { LoadDetailsModal } from './components/queries/LoadDetailsModal';
import { ViewDdlModal } from './components/ddl/ViewDdlModal';
import { StopQueryDialog } from './components/queries/StopQueryDialog';
import shared from './components/shared.module.css';

/**
 * AgentDB Phase 1 (16 Dec 2026)
 *
 * A faithful Radiant rebuild of the PM's AgentDB design (v7, 11 Dec 2026): same screens, labels,
 * states and rules. Nothing is improved here; gaps and explorations are measured against it.
 * Spec: ~/agentdb-data-store/2026-12-16-agentdb-phase-1-spec.md
 *
 * The control panel (bottom centre) jumps to any screen or state. It is not product UI.
 * Deep link: ?screen=<1 to 26> opens that screen of the walkthrough, e.g. ?screen=11.
 * Prototype only: ?state=disabled or ?state=empty opens the AgentDB page in that state (see store.ts).
 *
 * Explorations (explorations.ts): 'phase1' is the PM's design, 'x1' the designer's review (the
 * design the blind test, round 1, ran on), 'x2' its fixes (the design round 2 ran on) and 'x3' the
 * fixes from round 2. x3 shows unless ?exploration= says otherwise.
 */

/** Which nav item is lit for each view. */
const navOf = (v: View, review: boolean, unified: boolean): string => {
  switch (v.kind) {
    case 'objects':
      return 'objects';
    case 'agentdb':
    case 'profile':
      // Exploration 7: the AgentDB page is Storage.
      return unified ? 'storage' : 'agentdb';
    case 'table':
      // Phase 1 sends you to Data objects. The review keeps you in AgentDB. Exploration 7 is Data objects again.
      return review && !unified ? 'agentdb' : 'objects';
    case 'connections':
    case 'connection':
    case 'connectionWizard':
      return 'connections';
    case 'storageTable':
      return 'storage';
    case 'csv':
      return 'utilities';
    case 'other':
      return v.nav;
    case 'home':
      return 'home';
  }
};

// React's development mode runs an on-load effect twice, which clicked every step of a deep link
// twice (?screen=8 ended on Success, ?screen=17 stayed on step 1). This makes it run once per page load.
let deepLinkDone = false;

export const AgentDBPhase1: React.FC<{ lock?: string }> = ({ lock }) => {
  setLock(lock ?? null);
  const store = useStore();
  const { view, dialog } = store;
  const fixes = hasFixes(store.exploration);
  const r2 = hasRound2(store.exploration);

  // ?screen=N opens that numbered screen once, on load. The user flow links here.
  useEffect(() => {
    if (deepLinkDone) return;
    deepLinkDone = true;
    const n = Number(new URLSearchParams(window.location.search).get('screen'));
    const hit = SCREENS.flatMap((g) => g.items).find((i) => i.n === n);
    if (hit) hit.open(store);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Exploration 3: Escape closes the menu or the dialog that is open, and nothing else. Radiant
  // Play's own page also listens for Escape and leaves the prototype, so with a menu open the key
  // closed the whole prototype (blind test, round 1). The key is taken here first, before it
  // reaches that listener, and the open menu or dialog is closed in its place.
  const { setDialog } = store;
  const dialogOpen = dialog !== null;
  useEffect(() => {
    if (!r2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[role="menu"]')) {
        e.stopPropagation();
        const opener = document.querySelector<HTMLElement>('[aria-haspopup="menu"][aria-expanded="true"]');
        // A press outside is how Radiant's ActionMenu is told to close.
        document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        opener?.focus();
      } else if (dialogOpen) {
        e.stopPropagation();
        setDialog(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [r2, dialogOpen, setDialog]);

  const unified = hasUnified(store.exploration);
  const onNavigate = (id: string) => {
    if (id === 'home') return store.go({ kind: 'home' });
    if (id === 'agentdb') store.go({ kind: 'agentdb', tab: 'tables' });
    else if (id === 'storage') store.go({ kind: 'agentdb', tab: 'tables', stay: true });
    else if (id === 'objects' && unified) store.go({ kind: 'objects' });
    else if (id === 'connections') store.go({ kind: 'connections' });
    else store.go({ kind: 'other', nav: id });
  };

  const content = () => {
    switch (view.kind) {
      case 'objects':
        return <DataObjectsPage store={store} />;
      case 'agentdb':
        return <AgentDBPage store={store} tab={view.tab} loadsTable={view.loadsTable} />;
      case 'table':
        return <TablePage store={store} id={view.id} tab={view.tab} />;
      case 'profile':
        return <ProfilePage store={store} queryId={view.queryId} />;
      case 'connections':
        return <ConnectionsPage store={store} />;
      case 'connection':
        return <ConnectionPage store={store} id={view.id} />;
      case 'connectionWizard':
        return <ConnectionWizard store={store} connId={view.connId} from={view.from} />;
      case 'storageTable':
        return <StorageTablePage store={store} id={view.id} />;
      case 'csv':
        return <CsvFlow store={store} into={view.into} sample={view.sample} />;
      case 'other':
        return <NoData title={NAV_LABELS[view.nav] ?? view.nav} description="Not part of this prototype." />;
      case 'home':
        return <HomePage store={store} />;
    }
  };

  return (
    <Shell active={navOf(view, hasReview(store.exploration), unified)} onNavigate={onNavigate} steady={r2} unified={unified} noCache={hasNoPropsTab(store.exploration)} area={view.kind === 'home' || (view.kind === 'other' && INSIGHTS_IDS.includes(view.nav)) ? 'insights' : 'data'} onArea={(a) => (a === 'insights' ? store.go({ kind: 'home' }) : store.go(unified ? { kind: 'objects' } : { kind: 'other', nav: 'objects' }))} addMenu={(close) => <AddDataMenu store={store} close={close} />}>
     {/* Exploration 2 only: a wrapper with no box of its own, for the fixes that are plain CSS. */}
     <div className={[shared.noBox, fixes && shared.fixes, r2 && shared.fixes3].filter(Boolean).join(' ')}>
      {content()}

      {/* The key starts the dialog afresh when the exploration is switched while it is open. */}
      {dialog?.kind === 'ddl' && <TableDdlModal key={ddlOptionOf(store)} store={store} preset={dialog.preset} table={dialog.table} start={dialog.start} />}
      {dialog?.kind === 'load' && <LoadDataModal store={store} tableId={dialog.table} created={dialog.created} />}
      {dialog?.kind === 'mcp' && <McpModal store={store} />}
      {dialog?.kind === 'query' && <QueryViewModal store={store} id={dialog.id} />}
      {dialog?.kind === 'profile' && <ProfileModal store={store} id={dialog.id} />}
      {dialog?.kind === 'threshold' && <ThresholdModal store={store} />}
      {dialog?.kind === 'viewDdl' && <ViewDdlModal store={store} tableId={dialog.table} />}
      {dialog?.kind === 'loadDetails' && <LoadDetailsModal store={store} id={dialog.id} />}
      {dialog?.kind === 'stopQuery' && <StopQueryDialog store={store} id={dialog.id} back={dialog.back} />}
      {dialog?.kind === 'empty' && <EmptyTable store={store} tableId={dialog.table} />}
      {dialog?.kind === 'deleteTable' && <DeleteTable store={store} tableId={dialog.table} />}
      {dialog?.kind === 'csvInto' && <LoadCsvIntoTable store={store} tableId={dialog.table} />}

      {fixes ? (
        // Exploration 2: Radiant's Toast has no position of its own, so in Exploration 1 it sat
        // wherever the page ended: mid-screen on short pages, below the fold on long ones. Here it
        // is held at the foot of the window. Each message is a fresh Toast, so its timer starts over.
        <div className={shared.toastDock}>
          {store.toast && (
            <Toast
              key={store.toast.id}
              message={store.toast.message}
              type={store.toast.type ?? 'info'}
              actionText={store.toast.action?.label}
              onAction={store.toast.action?.run}
              duration={store.toast.action ? 8000 : 5000}
              onDismiss={() => store.clearToast(store.toast?.id)}
            />
          )}
        </div>
      ) : (
        <Toast message={store.toast?.message ?? ''} isVisible={store.toast !== null} onDismiss={() => store.clearToast()} type="info" />
      )}
      <ControlPanel store={store} />
     </div>
    </Shell>
  );
};

export default AgentDBPhase1;

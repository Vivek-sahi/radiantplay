import React, { useEffect, useState } from 'react';
import { AgentDBProvider, CreateTableInput, useAgentDB } from './store';
import { Shell } from './components/Shell';
import { HomePage } from './components/HomePage';
import { TableDetailPage } from './components/TableDetailPage';
import { CreateTableWizard } from './components/CreateTableWizard';
import { LoadCredentialsModal } from './components/LoadAccess';
import { FloatingToast } from './components/primitives';

type View = { page: 'home' } | { page: 'table'; tableId: string };

const AgentDBApp: React.FC = () => {
  const store = useAgentDB();
  const [view, setView] = useState<View>({ page: 'home' });
  const [wizardOpen, setWizardOpen] = useState(false);
  const [credsOpen, setCredsOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  // After the wizard creates a table, open its detail page once it lands in state.
  const [openAfterCreate, setOpenAfterCreate] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => setToast({ message, type });

  useEffect(() => {
    if (!openAfterCreate) return;
    const created = store.tables.find((t) => t.name === openAfterCreate);
    if (created) {
      setView({ page: 'table', tableId: created.id });
      setOpenAfterCreate(null);
    }
  }, [store.tables, openAfterCreate]);

  const activeTable = view.page === 'table' ? store.tables.find((t) => t.id === view.tableId) : undefined;

  useEffect(() => {
    if (view.page === 'table' && !activeTable) setView({ page: 'home' });
  }, [view, activeTable]);

  const handleCreate = (input: CreateTableInput) => {
    store.createTable(input);
    setWizardOpen(false);
    setOpenAfterCreate(input.name);
    showToast(`${input.name} is created. Point your ETL tool at it.`);
  };

  return (
    <Shell
      onResetDemo={() => {
        store.resetDemo();
        setView({ page: 'home' });
        setCredsOpen(false);
        setWizardOpen(false);
        showToast('Demo reset to the empty state.', 'info');
      }}
    >
      {view.page === 'home' || !activeTable ? (
        <HomePage
          onOpenTable={(tableId) => setView({ page: 'table', tableId })}
          onCreateTable={() => setWizardOpen(true)}
          onOpenCredentials={() => setCredsOpen(true)}
          toast={showToast}
        />
      ) : (
        <TableDetailPage table={activeTable} onBack={() => setView({ page: 'home' })} toast={showToast} />
      )}

      {wizardOpen && (
        <CreateTableWizard
          existingNames={store.tables.map((t) => t.name)}
          onClose={() => setWizardOpen(false)}
          onCreate={handleCreate}
        />
      )}

      {credsOpen && (
        <LoadCredentialsModal
          credentials={store.credentials}
          tables={store.tables}
          onClose={() => setCredsOpen(false)}
          onGenerate={store.generateCredentials}
          onRotate={store.rotatePassword}
          onRevoke={store.revokeCredentials}
          onS3Pull={(tableId) => {
            store.simulateLoad(tableId);
            const t = store.tables.find((x) => x.id === tableId);
            showToast(`${t?.name ?? 'Table'} is loaded.`, 'success');
          }}
          toast={showToast}
        />
      )}

      {toast && <FloatingToast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
    </Shell>
  );
};

const AgentDBStore: React.FC = () => (
  <AgentDBProvider>
    <AgentDBApp />
  </AgentDBProvider>
);

export default AgentDBStore;

import React, { useMemo, useState } from 'react';
import { ActionMenu, ActionMenuItem, Button, Card, Horizontal, Icon, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import { systemColors } from '@tokens/colors';
import { StoreTable } from '../types';
import { formatBytes, formatWhen, STORE_NAME } from '../data';
import { useAgentDB } from '../store';
import { LoadAccessCard } from './LoadAccess';
import { DropTableModal, LoadRunningModal } from './TableModals';
import { SectionHeader, StatusPill } from './primitives';
import styles from './HomePage.module.css';

const c = systemColors.light;

interface HomePageProps {
  onOpenTable: (tableId: string) => void;
  onCreateTable: () => void;
  onOpenCredentials: () => void;
  toast: (message: string, type?: 'success' | 'info') => void;
}

type SortKey = 'name' | 'size';

export const HomePage: React.FC<HomePageProps> = ({ onOpenTable, onCreateTable, onOpenCredentials, toast }) => {
  const store = useAgentDB();
  const [dropping, setDropping] = useState<StoreTable | null>(null);
  const [blocked, setBlocked] = useState<StoreTable | null>(null);
  const [menuKey, setMenuKey] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const entry = store.tables.length === 0;
  const totalBytes = store.tables.reduce((sum, t) => sum + t.sizeBytes, 0);

  const sorted = useMemo(() => {
    const tables = [...store.tables];
    tables.sort((a, b) =>
      sortKey === 'name' ? a.name.localeCompare(b.name) : a.sizeBytes - b.sizeBytes,
    );
    if (!sortAsc) tables.reverse();
    return tables;
  }, [store.tables, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((asc) => !asc);
    else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  return (
    <Vertical gap={spacing.F}>
      <Horizontal justify="space-between" align="center">
        <Vertical gap={spacing.A}>
          <Typography variant="page-title" color="base" noMargin>
            {STORE_NAME}
          </Typography>
          <Typography variant="footnote" color="gray-light" noMargin>
            {entry
              ? 'No tables yet'
              : `${store.tables.length} ${store.tables.length === 1 ? 'table' : 'tables'} · ${formatBytes(totalBytes)}`}
          </Typography>
        </Vertical>
        <Horizontal gap={spacing.B} align="center">
          <Button variant="secondary" icon="key" onClick={onOpenCredentials}>
            Load credentials
          </Button>
          <Button variant="primary" icon="plus" onClick={onCreateTable}>
            Create table
          </Button>
        </Horizontal>
      </Horizontal>

      {entry && (
        <LoadAccessCard
          credentials={store.credentials}
          onGenerate={store.generateCredentials}
          onRotate={store.rotatePassword}
          onRevoke={store.revokeCredentials}
          toast={toast}
        />
      )}

      {!entry && (
      <Card className={styles.sectionCard}>
        <Vertical gap={spacing.D} className={styles.sectionBody}>
          <SectionHeader title="Tables" />
          {store.tables.length === 0 ? (
            <Vertical gap={spacing.C} align="start">
              <Typography variant="body-normal" color="gray-light" noMargin>
                No tables yet. Create your first table, then point your ETL tool at it — tables must exist before
                loading.
              </Typography>
              <Button variant="secondary" icon="plus" onClick={onCreateTable}>
                Create table
              </Button>
            </Vertical>
          ) : (
            <div className={styles.list}>
              <div className={styles.listHead}>
                <button type="button" className={`${styles.headCell} ${styles.cellName}`} onClick={() => toggleSort('name')}>
                  Name {sortKey === 'name' ? (sortAsc ? '↑' : '↓') : ''}
                </button>
                <span className={`${styles.headCell} ${styles.cellSchema}`}>Schema</span>
                <button type="button" className={`${styles.headCell} ${styles.cellSize}`} onClick={() => toggleSort('size')}>
                  Size {sortKey === 'size' ? (sortAsc ? '↑' : '↓') : ''}
                </button>
                <span className={`${styles.headCell} ${styles.cellWhen}`}>Last updated</span>
                <span className={styles.cellMenu} />
              </div>
              {sorted.map((table) => (
                <div
                  key={table.id}
                  className={styles.listRow}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenTable(table.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onOpenTable(table.id);
                  }}
                >
                  <span className={`${styles.cell} ${styles.cellName}`}>
                    <Icon name="table" size="s" color={c['content-secondary']} />
                    <Typography variant="body-normal" color="accent" noMargin>
                      {table.name}
                    </Typography>
                    {table.loading ? (
                      <StatusPill kind="info" label="Load in progress" />
                    ) : (
                      table.state === 'empty' && <StatusPill kind="neutral" label="Created, empty" />
                    )}
                  </span>
                  <span className={`${styles.cell} ${styles.cellSchema}`}>
                    <Typography variant="body-normal" color="gray-light" noMargin>
                      {table.schema}
                    </Typography>
                  </span>
                  <span className={`${styles.cell} ${styles.cellSize}`}>
                    <Typography variant="body-normal" color="base" noMargin>
                      {table.state === 'loaded' ? formatBytes(table.sizeBytes) : '—'}
                    </Typography>
                  </span>
                  <span className={`${styles.cell} ${styles.cellWhen}`}>
                    <Typography variant="body-normal" color="gray-light" noMargin>
                      {formatWhen(table.lastUpdated)}
                    </Typography>
                  </span>
                  <span
                    className={styles.cellMenu}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    role="presentation"
                  >
                    <ActionMenu
                      key={`row-${table.id}-${menuKey}`}
                      placement="bottom-end"
                      trigger={
                        <Button variant="tertiary" size="small" iconOnly icon="more" aria-label={`Actions for ${table.name}`}>
                          Actions
                        </Button>
                      }
                    >
                      <ActionMenuItem
                        label="Delete table"
                        destructive
                        onClick={() => {
                          if (table.loading) setBlocked(table);
                          else setDropping(table);
                          setMenuKey((k) => k + 1);
                        }}
                      />
                    </ActionMenu>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Vertical>
      </Card>
      )}

      {blocked && <LoadRunningModal table={blocked} onClose={() => setBlocked(null)} />}

      {dropping && (
        <DropTableModal
          table={dropping}
          onCancel={() => setDropping(null)}
          onConfirm={() => {
            store.dropTable(dropping.id);
            toast(`${dropping.name} is deleted.`, 'info');
            setDropping(null);
          }}
        />
      )}
    </Vertical>
  );
};

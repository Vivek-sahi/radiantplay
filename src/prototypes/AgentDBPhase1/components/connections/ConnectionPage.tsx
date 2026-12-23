import React, { useState } from 'react';
import { Avatar, Breadcrumb, Button, Link, NoData, SearchBar, Table, Typography } from '@/components';
import type { TableColumn } from '@/components';
import type { Store } from '../../store';
import type { AgentTable } from '../../types';
import { agoStamp } from '../../lib/format';
import { SourceTile } from './SourceTile';
import { hasFixes, hasRound2 } from '../../explorations';
import { openWizard } from './wizardStart';
import { Hint } from '../bits';
import shared from '../shared.module.css';
import styles from './connections.module.css';

/**
 * A connection's page, as it is in ThoughtSpot today: Edit, Manage tables, and its tables.
 * Each table opens the same table page in Data workspace.
 */
export const ConnectionPage: React.FC<{ store: Store; id: number }> = ({ store, id }) => {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const c = store.conns.find((x) => x.id === id);
  if (!c) return <NoData title="Connections" description="Not part of this prototype." />;

  const r2 = hasRound2(store.exploration);
  const wide = (px: number): string | undefined => (r2 ? `${px}px` : undefined);
  const q = query.trim().toLowerCase();
  const shown = store.tables.filter((t) => t.iceberg?.connId === c.id && (!q || t.id.toLowerCase().includes(q)));

  /** Edit opens the flow on its configure step, Manage tables on its select tables step. */
  const wizard = (step: 2 | 3) => {
    if (c.type !== 'Iceberg') {
      store.say(`${c.name} is not part of this prototype`);
      return;
    }
    openWizard(store, c.id, step);
  };

  const columns: TableColumn<AgentTable>[] = [
    {
      key: 'id',
      label: 'Table name',
      render: (_v, t) => (
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            store.go({ kind: 'table', id: t.id, tab: 'columns' });
          }}
        >
          {t.id}
        </Link>
      ),
    },
    { key: 'tags', label: 'Tags', width: wide(120), render: () => null },
    { key: 'joins', label: 'Joins', width: wide(96), render: () => 0 },
    { key: 'modified', label: 'Modified', width: wide(160), render: (_v, t) => <Hint tip={t.modified}>{agoStamp(t.modified)}</Hint> },
    { key: 'author', label: 'Creator', width: wide(208), render: (_v, t) => <Avatar name={t.author} size="s" showName /> },
  ];

  return (
    <div className={shared.page}>
      {/* Exploration 2 on: the way back is a Radiant Breadcrumb, as PageHeader draws it. The header
          below keeps its source tile, which PageHeader's text title cannot hold. Phase 1 keeps the PM's link. */}
      {hasFixes(store.exploration) ? (
        <Breadcrumb items={[{ label: 'Connections', onClick: () => store.go({ kind: 'connections' }) }, { label: c.name }]} showCurrent={false} />
      ) : (
        <div>
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              store.go({ kind: 'connections' });
            }}
          >
            ‹ Connections
          </Link>
        </div>
      )}
      <div className={styles.header}>
        <div className={styles.headerText}>
          <div className={styles.name}>
            <SourceTile name={c.type} fixes={hasFixes(store.exploration)} generic={r2} />
            <Typography variant="page-title" as="h1" noMargin>
              {c.name}
            </Typography>
          </div>
          <Typography variant="body-normal" color="gray" noMargin>
            {c.desc || 'Add a description of your connection here'}
          </Typography>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" onClick={() => wizard(2)}>
            Edit
          </Button>
          <Button variant="secondary" onClick={() => wizard(3)}>
            Manage tables
          </Button>
          <Button variant="tertiary" icon="more" iconOnly aria-label="More" title="More" onClick={() => store.say('Not part of this prototype')}>
            More
          </Button>
        </div>
      </div>
      <div className={shared.filters}>
        <div className={shared.search}>
          <SearchBar size="md" placeholder="Search" value={query} onChange={setQuery} onClear={() => setQuery('')} />
        </div>
      </div>
      <div className={r2 ? `${shared.tableWrap} ${shared.colsFixed} ${shared.colsConn}` : shared.tableWrap}>
        <Table
          hoverable
          selectable
          selectedKeys={selected}
          onSelectionChange={setSelected}
          rowKey="id"
          data={shown as unknown as Record<string, unknown>[]}
          columns={columns as unknown as TableColumn<Record<string, unknown>>[]}
          emptyMessage="No rows to show"
        />
      </div>
      <Typography variant="body-normal" color="gray" className={styles.showing} noMargin>
        Showing 1 - {shown.length}
      </Typography>
    </div>
  );
};

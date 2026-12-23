import React, { useState } from 'react';
import { ActionMenu, ActionMenuItem, ActionMenuItemGroup, Avatar, Button, Link, PageHeader, SearchBar, Table, Typography } from '@/components';
import type { TableColumn } from '@/components';
import type { Store } from '../../store';
import { CMENU, type Conn } from '../../data/connections';
import { ago, when } from '../../lib/format';
import { SourceTile } from './SourceTile';
import { hasFixes, hasRound2, hasV2 } from '../../explorations';
import { Hint } from '../bits';
import shared from '../shared.module.css';
import styles from './connections.module.css';

/** The row menu, split into its groups at each divider. */
const MENU_GROUPS: string[][] = CMENU.reduce<string[][]>((g, x) => {
  if (x === '-') g.push([]);
  else g[g.length - 1].push(x);
  return g;
}, [[]]);

/**
 * Data workspace > Connections, as it is in ThoughtSpot today. Iceberg connections are made and
 * listed here like any other connection.
 */
export const ConnectionsPage: React.FC<{ store: Store }> = ({ store }) => {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const r2 = hasRound2(store.exploration);
  // Exploration 3: each column has a width, so a new connection or a search moves nothing.
  const wide = (px: number): string | undefined => (r2 ? `${px}px` : undefined);
  const q = query.trim().toLowerCase();
  // Exploration 10 (blind test, round 3): no "AgentDB" connection in the list; ThoughtSpot's own storage isn't a connection.
  const shown = store.conns.filter((c) => (!q || c.name.toLowerCase().includes(q) || c.type.toLowerCase().includes(q)) && !(hasV2(store.exploration) && c.type === 'AgentDB'));

  const open = (c: Conn) => {
    if (c.type !== 'Iceberg') {
      store.say(`${c.name} is not part of this prototype`);
      return;
    }
    store.go({ kind: 'connection', id: c.id });
  };

  const columns: TableColumn<Conn>[] = [
    {
      key: 'type',
      label: 'Source',
      width: wide(180),
      render: (_v, c) => (
        <span className={styles.source}>
          <SourceTile name={c.type} fixes={hasFixes(store.exploration)} generic={r2} />
          {c.type}
        </span>
      ),
    },
    {
      key: 'name',
      label: 'Connection & configuration name',
      render: (_v, c) => (
        <Link
          href="#"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            open(c);
          }}
        >
          {c.name}
        </Link>
      ),
    },
    { key: 'tags', label: 'Tags', width: wide(96), render: () => null },
    { key: 'csv', label: 'CSV data upload', width: wide(160) },
    { key: 'policy', label: 'Policy', width: wide(112) },
    { key: 'age', label: 'Modified', width: wide(148), render: (_v, c) => <Hint tip={when(c.age)}>{ago(c.age)}</Hint> },
    { key: 'author', label: 'Author', width: wide(184), render: (_v, c) => <Avatar name={c.author} size="s" showName /> },
    {
      key: 'menu',
      label: '',
      align: 'right',
      width: wide(72),
      render: () => (
        <ActionMenu
          placement="bottom-end"
          trigger={
            <Button variant="tertiary" size="small" icon="more" iconOnly aria-label="More" title="More">
              More
            </Button>
          }
        >
          {MENU_GROUPS.map((group) => (
            <ActionMenuItemGroup key={group[0]}>
              {group.map((label) => (
                <ActionMenuItem key={label} label={label} onClick={() => store.say('Not part of this prototype')} />
              ))}
            </ActionMenuItemGroup>
          ))}
        </ActionMenu>
      ),
    },
  ];

  return (
    <div className={shared.page}>
      <PageHeader title="Connections" />
      <div className={shared.filters}>
        <div className={shared.search}>
          <SearchBar size="md" placeholder="Search" value={query} onChange={setQuery} onClear={() => setQuery('')} />
        </div>
        <span className={shared.grow} />
        <Button variant="secondary" onClick={() => store.go({ kind: 'connectionWizard' })}>
          Create connection
        </Button>
      </div>
      <div className={r2 ? `${shared.tableWrap} ${shared.tableOpen} ${shared.colsFixed} ${shared.colsConns}` : shared.tableWrap}>
        <Table
          hoverable
          selectable
          selectedKeys={selected}
          onSelectionChange={setSelected}
          rowKey={(row) => String(row.id)}
          data={shown as unknown as Record<string, unknown>[]}
          columns={columns as unknown as TableColumn<Record<string, unknown>>[]}
          emptyMessage="No rows to show"
        />
      </div>
      <Typography variant="body-normal" color="gray" className={styles.showing} noMargin>
        Showing 1 - {store.conns.length}
      </Typography>
    </div>
  );
};

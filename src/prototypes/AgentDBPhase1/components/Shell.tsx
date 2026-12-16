import React from 'react';
import { AppShell } from '@/components';
import type { AppSidebarProps, SidebarTab, SidebarCategory } from '@/components/AppSidebar';
import type { GlobalHeaderProps } from '@/components/GlobalHeader';
import { sysVar } from '@tokens/colors';
import { ME } from '../lib/format';
import styles from './Shell.module.css';

// The Data workspace nav. AgentDB sits right after Connections (PM prototype v7, 11 Dec 2026).
const SIDEBAR_TABS: SidebarTab[] = [
  { id: 'insights', label: 'Insights', headerTitle: 'Insights' },
  { id: 'data', label: 'Data', headerTitle: 'Data workspace', showAddButton: true },
];

const CATEGORIES: Record<string, SidebarCategory[]> = {
  insights: [],
  data: [
    {
      items: [
        { id: 'objects', label: 'Data objects' },
        { id: 'connections', label: 'Connections' },
        { id: 'agentdb', label: 'AgentDB' },
        { id: 'analyst-studio', label: 'Analyst Studio', isExternal: true },
        { id: 'utilities', label: 'Utilities' },
        { id: 'sync', label: 'Sync' },
      ],
    },
    {
      title: 'Spotter memory',
      items: [
        { id: 'context-sources', label: 'Context sources' },
        { id: 'context-center', label: 'Context Center' },
        { id: 'context-improvements', label: 'Context improvements' },
      ],
    },
    {
      title: 'Governance',
      items: [
        { id: 'usage', label: 'Usage' },
        { id: 'dbt', label: 'dbt' },
        { id: 'liveboard-verification', label: 'Liveboard verification' },
      ],
    },
  ],
};

export const NAV_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.data.flatMap((cat) => cat.items.map((i) => [i.id, i.label])),
);

export const Shell: React.FC<{
  active: string;
  onNavigate: (id: string) => void;
  children: React.ReactNode;
  /** Exploration 3: the page keeps room for its scrollbar, so content does not move sideways when a list gets short. */
  steady?: boolean;
}> = ({ active, onNavigate, children, steady }) => {
  const headerProps: GlobalHeaderProps = {
    searchPlaceholder: 'Search your library',
    searchMode: 'trigger',
    userName: ME,
    notificationCount: 3,
  };

  const sidebarProps: AppSidebarProps = {
    tabs: SIDEBAR_TABS,
    activeTab: 'data',
    onTabChange: () => {},
    categories: CATEGORIES,
    selectedNav: active,
    onNavSelect: (id) => {
      if (id !== 'analyst-studio') onNavigate(id);
    },
  };

  return (
    <AppShell className={styles.shell} headerProps={headerProps} sidebarProps={sidebarProps} contentBackground={sysVar('background-base')}>
      <div className={steady ? `${styles.content} ${styles.steady}` : styles.content} data-agentdb-scroll>{children}</div>
    </AppShell>
  );
};

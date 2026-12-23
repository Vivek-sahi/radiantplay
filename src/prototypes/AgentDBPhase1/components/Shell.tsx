import React, { useEffect, useRef, useState } from 'react';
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

/** Round 4: the Insights nav, for the neutral home start. Only Home is built. */
export const INSIGHTS_IDS = ['home', 'spotter', 'liveboards', 'answers'];

const CATEGORIES: Record<string, SidebarCategory[]> = {
  insights: [
    {
      items: [
        { id: 'home', label: 'Home' },
        { id: 'spotter', label: 'Spotter' },
        { id: 'liveboards', label: 'Liveboards' },
        { id: 'answers', label: 'Answers' },
      ],
    },
  ],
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

/**
 * Exploration 7, "Unified": the Data workspace nav as the product has it today (Vivek's screenshot,
 * 18 Dec), with no AgentDB item. Storage, for the data ThoughtSpot holds, sits after Connections:
 * that place is a proposal for the designer to rule on.
 */
const UNIFIED_CATEGORIES: SidebarCategory[] = [
  {
    items: [
      { id: 'objects', label: 'Data objects' },
      { id: 'connections', label: 'Connections' },
      { id: 'storage', label: 'Storage' },
      { id: 'analyst-studio', label: 'Analyst Studio', isExternal: true },
      { id: 'utilities', label: 'Utilities' },
    ],
  },
  { title: 'Spotter memory', items: [{ id: 'memory-sources', label: 'Memory sources' }] },
  {
    title: 'Governance',
    items: [
      { id: 'dbt', label: 'dbt' },
      { id: 'data-cache', label: 'Data Cache' },
    ],
  },
];

/** Exploration 8 (Unified option B, designer's ruling 18 Dec): no Data Cache item; cached models live in Storage. */
const unifiedCategories = (noCache?: boolean): SidebarCategory[] =>
  noCache
    ? UNIFIED_CATEGORIES.map((c) => (c.title === 'Governance' ? { ...c, items: c.items.filter((i) => i.id !== 'data-cache') } : c))
    : UNIFIED_CATEGORIES;

export const NAV_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.data.concat(UNIFIED_CATEGORIES, CATEGORIES.insights).flatMap((cat) => cat.items.map((i) => [i.id, i.label])),
);

export const Shell: React.FC<{
  active: string;
  onNavigate: (id: string) => void;
  children: React.ReactNode;
  /** Exploration 3: the page keeps room for its scrollbar, so content does not move sideways when a list gets short. */
  steady?: boolean;
  /** Exploration 7: the unified nav, and the menu the + beside "Data workspace" opens. */
  unified?: boolean;
  addMenu?: (close: () => void) => React.ReactNode;
  /** Exploration 8: no Data Cache item in the nav. */
  noCache?: boolean;
  /** Round 4: which sidebar tab shows (Insights for the neutral home start) and how to switch. */
  area?: 'insights' | 'data';
  onArea?: (area: 'insights' | 'data') => void;
}> = ({ active, onNavigate, children, steady, unified, addMenu, noCache, area = 'data', onArea }) => {
  // Exploration 7: the + beside "Data workspace" opens one menu, under the button.
  const [menuAt, setMenuAt] = useState<{ top: number; left: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuAt) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      if ((e.target as HTMLElement).closest?.('[aria-label="Add"]')) return;
      setMenuAt(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuAt]);
  const openAdd = () => {
    if (menuAt) return setMenuAt(null);
    const b = document.querySelector<HTMLElement>('[aria-label="Add"]')?.getBoundingClientRect();
    if (b) setMenuAt({ top: b.bottom + 6, left: b.left });
  };
  const tabs: SidebarTab[] = unified ? SIDEBAR_TABS.map((t) => (t.id === 'data' ? { ...t, onAddClick: openAdd } : t)) : SIDEBAR_TABS;
  const headerProps: GlobalHeaderProps = {
    searchPlaceholder: 'Search your library',
    searchMode: 'trigger',
    userName: ME,
    notificationCount: 3,
  };

  const sidebarProps: AppSidebarProps = {
    tabs,
    activeTab: area,
    onTabChange: (id) => onArea?.(id as 'insights' | 'data'),
    categories: unified ? { ...CATEGORIES, data: unifiedCategories(noCache) } : CATEGORIES,
    selectedNav: active,
    onNavSelect: (id) => {
      if (id !== 'analyst-studio') onNavigate(id);
    },
  };

  return (
    <AppShell className={styles.shell} headerProps={headerProps} sidebarProps={sidebarProps} contentBackground={sysVar('background-base')}>
      <div className={steady ? `${styles.content} ${styles.steady}` : styles.content} data-agentdb-scroll>{children}</div>
      {menuAt && addMenu && (
        <div ref={menuRef} className={styles.addMenu} style={{ top: menuAt.top, left: menuAt.left }}>
          {addMenu(() => setMenuAt(null))}
        </div>
      )}
    </AppShell>
  );
};

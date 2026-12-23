import React, { useState } from 'react';
import { Button, Menu, Tabs, Typography } from '@/components';
import { isLocked, type Store } from '../store';
import { SCREENS, STATES, type JumpGroup } from '../screens';
import { EXPLORATIONS } from '../explorations';
import { copyText } from './bits';
import styles from './ControlPanel.module.css';

/** The journey map of the PM's design. Each of its steps links back here with ?screen=N. */
const USER_FLOW = 'file:///Users/vivek.sahi/agentdb-data-store/user-flow/index.html';

type PanelTab = 'screens' | 'states' | 'explorations';

const TABS: { id: PanelTab; label: string }[] = [
  { id: 'screens', label: 'Screens' },
  { id: 'states', label: 'States' },
  { id: 'explorations', label: 'Explorations' },
];

const Groups: React.FC<{ groups: JumpGroup[]; onPick: (open: (s: Store) => void) => void }> = ({ groups, onPick }) => (
  <>
    {groups.map((g) => (
      <div key={g.title}>
        <div className={styles.group}>
          <Typography variant="footnote" color="gray-light" noMargin>
            {g.title}
          </Typography>
        </div>
        {g.items.map((it) => (
          <Menu.Item
            key={(it.n ?? '') + it.label}
            icon={it.n !== undefined ? <span className={styles.n}>{it.n}</span> : undefined}
            description={it.hint}
            className={styles.item}
            onClick={() => onPick(it.open)}
          >
            {it.label}
          </Menu.Item>
        ))}
      </div>
    ))}
  </>
);

/**
 * Prototype controls. Not product UI.
 * Jumps to any of the 26 screens, to states the walkthrough does not number, and switches between
 * UI explorations. Reset puts the sample data back.
 */
export const ControlPanel: React.FC<{ store: Store }> = ({ store }) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PanelTab>('screens');

  const pick = (go: (s: Store) => void) => {
    store.setDialog(null);
    go(store);
    setOpen(false);
  };

  return (
    <>
      {open && (
        <div className={styles.panel} role="dialog" aria-label="Prototype controls">
          <div className={styles.head}>
            <div>
              <Typography variant="p-bold" noMargin>
                Prototype controls
              </Typography>
              <Typography variant="footnote" color="gray-light" noMargin>
                Not part of the product
              </Typography>
            </div>
            <Button variant="tertiary" size="small" icon="cross" iconOnly aria-label="Close" onClick={() => setOpen(false)}>
              Close
            </Button>
          </div>
          <div className={styles.tabs}>
            {/* The engineering build shows screens and states only: no explorations, no user flow. */}
            <Tabs size="small" tabs={isLocked() ? TABS.filter((t) => t.id !== 'explorations') : TABS} activeTab={tab} onTabChange={(id) => setTab(id as PanelTab)} />
          </div>
          <div className={styles.body}>
            {/* A numbered screen is always the page as it is when AgentDB is turned on. */}
            {tab === 'screens' && <Groups groups={SCREENS} onPick={(go) => { store.setEnabled(true); pick(go); }} />}
            {tab === 'states' && <Groups groups={STATES} onPick={pick} />}
            {tab === 'explorations' && !isLocked() && (
              <>
                {EXPLORATIONS.filter((e) => !['x1', 'x2', 'x3', 'x4'].includes(e.id) || e.id === store.exploration).map((e) => (
                  <Menu.Item key={e.id} description={e.note} active={store.exploration === e.id} className={styles.item} onClick={() => store.setExploration(e.id)}>
                    {e.label}
                  </Menu.Item>
                ))}
                <div className={styles.group}>
                  <Typography variant="footnote" color="gray-light" noMargin>
                    Explorations are added here as they are built. Each one is compared with Phase 1.
                  </Typography>
                </div>
              </>
            )}
          </div>
          {/* The user flow is a file on this machine. A browser will not open a file: link from an
              http page, so the path is shown to copy and paste into the address bar. */}
          {!isLocked() && (
          <div className={styles.flow}>
            <div className={styles.flowText}>
              <Typography variant="footnote" color="gray-light" noMargin>
                User flow. Copy the path and paste it in the address bar.
              </Typography>
              <span className={styles.path}>{USER_FLOW}</span>
            </div>
            <Button
              variant="tertiary"
              size="small"
              icon="copy"
              onClick={() => {
                copyText(USER_FLOW);
                store.say('Path copied. Paste it in the address bar.');
              }}
            >
              Copy
            </Button>
          </div>
          )}
          <div className={styles.foot}>
            <Typography variant="footnote" color="gray-light" noMargin>
              Sample data changes as you use the prototype.
            </Typography>
            <Button
              variant="secondary"
              size="small"
              onClick={() => {
                store.reset();
                store.say('Sample data reset');
                setOpen(false);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      )}
      <div className={styles.fab}>
        <Button variant="secondary" size="small" icon="settings" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          Prototype controls
        </Button>
      </div>
    </>
  );
};

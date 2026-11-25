import React, { useState } from 'react';
import { ActionMenu, ActionMenuItem, Button, Horizontal, Icon, Typography } from '@/components';
import { spacing } from '@tokens/spacing';
import { systemColors } from '@tokens/colors';
import { StatusPill } from './primitives';
import styles from './Shell.module.css';

const c = systemColors.light;

/**
 * Standalone app chrome. AgentDB is its own product — no ThoughtSpot navigation,
 * no sidebar. One top bar and the page.
 */
export const Shell: React.FC<{ onResetDemo: () => void; children: React.ReactNode }> = ({ onResetDemo, children }) => {
  // ActionMenu doesn't close on item click; remount it after an action.
  const [menuKey, setMenuKey] = useState(0);

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <Horizontal gap={spacing.C} align="center">
          <Icon name="database" size="l" color={c['content-brand']} aria-label="AgentDB" />
          <Typography variant="content-label" color="base" noMargin>
            AgentDB
          </Typography>
          <StatusPill kind="neutral" label="Beta" />
        </Horizontal>
        <Horizontal gap={spacing.D} align="center">
          <Typography variant="footnote" color="gray-light" noMargin>
            Phase 1 · Bring your ETL&apos;d data
          </Typography>
          <ActionMenu
            key={menuKey}
            placement="bottom-end"
            trigger={
              <Button variant="tertiary" size="small" icon="chevron-down" iconPosition="trailing">
                Demo
              </Button>
            }
          >
            <ActionMenuItem
              label="Reset demo to empty state"
              onClick={() => {
                onResetDemo();
                setMenuKey((k) => k + 1);
              }}
            />
          </ActionMenu>
        </Horizontal>
      </header>
      <main className={styles.content}>{children}</main>
    </div>
  );
};

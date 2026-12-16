import type { Store } from '../../store';

// The store's view carries only the connection, not which step to open on. Edit opens the flow on
// its configure step (2), Manage tables on its select tables step (3). Kept here, beside the flow.
let startStep: 2 | 3 = 3;

/** Opens the flow on an existing connection, on the given step. */
export function openWizard(store: Store, connId: number, step: 2 | 3): void {
  startStep = step;
  store.go({ kind: 'connectionWizard', connId });
}

/** The step the flow opens on for an existing connection. */
export const wizardStartStep = (): 2 | 3 => startStep;

/**
 * Exploration 2: opens create connection from AgentDB, with Iceberg picked already. The flow still
 * starts on its first step, so the person sees where they are; Cancel goes back to AgentDB.
 */
export function openIcebergWizard(store: Store): void {
  store.go({ kind: 'connectionWizard', from: 'agentdb' });
}

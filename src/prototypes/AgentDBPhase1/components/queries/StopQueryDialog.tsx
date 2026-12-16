import React from 'react';
import { Button, ConfirmDialog, Typography } from '@/components';
import type { Store } from '../../store';
import { fmtDur, fmtSize } from '../../lib/format';
import { hasRound2 } from '../../explorations';
import { Dialog } from '../bits';
import { runningNow, useTick } from './listBits';
import shared from '../shared.module.css';
import styles from './queries.module.css';

/**
 * Exploration 2: the question before a running query is stopped (blind test, round 1, task 10).
 * In Exploration 1 the stop control was a small red square that turned into "Confirm cancel" in
 * the row, which shifted the table and put two opposite verbs side by side. Here the row has a
 * button that says "Stop query", and this dialog asks once, with what tells one running query from
 * another: who runs it, on which tables, for how long, and how much it has read so far.
 * One word throughout: the button stops, and the status then reads "Stopped".
 */
export const StopQueryDialog: React.FC<{ store: Store; id: number; /** Go back to the query view afterwards. */ back?: boolean }> = ({ store, id, back }) => {
  const q = store.queries.find((x) => x.id === id);
  const after = () => store.setDialog(back ? { kind: 'query', id } : null);
  const r2 = hasRound2(store.exploration);
  const tick = useTick(r2);
  if (!q || q.status !== 'Running') return null;

  // Exploration 3 (blind test, round 2, task 10): the same question in the one dialog style, a
  // Radiant Modal with a title bar and a footer, where it was the only centred dialog with an icon.
  // The time and the data read keep counting, as they do in the list.
  if (r2) {
    const now = runningNow(q, tick);
    const stopNow = () => {
      store.setQueries((prev) => prev.map((x) => (x.id === id ? { ...x, status: 'Stopped', ms: now.ms, scanB: now.scanB } : x)));
      after();
      store.say(`Query stopped after ${fmtDur(now.ms)}`, { type: 'success' });
    };
    return (
      <Dialog
        title="Stop this query?"
        size="M1"
        onClose={after}
        secondary={
          <Button variant="secondary" onClick={after}>
            Keep running
          </Button>
        }
        primary={
          <Button variant="primary" onClick={stopNow}>
            Stop query
          </Button>
        }
      >
        <Typography variant="body-normal" color="gray" noMargin>
          {q.user} has run it on {q.tables.join(', ')} for <span className={shared.num}>{fmtDur(now.ms)}</span>. It has read <span className={shared.num}>{fmtSize(now.scanB)}</span> so far.
        </Typography>
        <span className={`${shared.mono} ${styles.stopSql}`}>{q.sql}</span>
      </Dialog>
    );
  }

  const stop = () => {
    store.setQueries((prev) => prev.map((x) => (x.id === id ? { ...x, status: 'Stopped' } : x)));
    after();
    store.say(`Query stopped after ${fmtDur(q.ms)}`, { type: 'success' });
  };

  return (
    <ConfirmDialog
      isOpen
      status="warning"
      title="Stop this query?"
      confirmText="Stop query"
      cancelText="Keep running"
      onConfirm={stop}
      onCancel={after}
      message={
        <div className={styles.stopBody}>
          <Typography variant="body-normal" color="gray" noMargin>
            {q.user} has run it on {q.tables.join(', ')} for {fmtDur(q.ms)}. It has read {fmtSize(q.scanB)} so far.
          </Typography>
          <span className={`${shared.mono} ${styles.stopSql}`}>{q.sql}</span>
        </div>
      }
    />
  );
};

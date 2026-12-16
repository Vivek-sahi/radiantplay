import React, { useState } from 'react';
import { Button, Modal, ModalFooter, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import { fmtDur, fmtRows, fmtSize, friendly, NOW, when } from '../../lib/format';
import { hasFixes, hasRound2 } from '../../explorations';
import { CloseButton, Code, CodeBlock, CopyButton, Dialog, exactAt, Fact, StatusText } from '../bits';
import { queryAdvice } from './advice';
import shared from '../shared.module.css';
import { runningNow, StopIcon, useTick } from './listBits';
import { hasProf } from './profile';
import styles from './queries.module.css';

/**
 * One query: its id, the facts the list leaves out, the SQL, and the reason if it failed.
 * A running query can be cancelled from here; a completed one over the threshold links to its profile.
 */
export const QueryViewModal: React.FC<{ store: Store; id: number }> = ({ store, id }) => {
  /** Cancel query was clicked; waiting for Confirm cancel. */
  const [ask, setAsk] = useState(false);
  const q = store.queries.find((x) => x.id === id);
  const close = () => store.setDialog(null);
  const r2 = hasRound2(store.exploration);
  const tick = useTick(r2 && q?.status === 'Running');
  if (!q) return null;

  // Exploration 3 (blind test, round 2). The one dialog style and width. The footer's left action
  // is a quiet Radiant Button, as in every other dialog. The exact time names the month. A running
  // query's time and data read keep counting.
  if (r2) {
    const running = q.status === 'Running';
    const now = running ? runningNow(q, tick) : { ms: q.ms, scanB: q.scanB };
    const hasProfile = hasProf(q, store.profMin);
    const at = NOW - q.age * 1000;
    return (
      <Dialog
        title={q.status === 'Failed' ? 'Failed query' : 'Query'}
        onClose={close}
        left={
          running ? (
            <Button variant="tertiary" onClick={() => store.setDialog({ kind: 'stopQuery', id: q.id, back: true })}>
              Stop query
            </Button>
          ) : hasProfile ? (
            <Button
              variant="tertiary"
              // Designer's ruling, 16 Dec: the profile opens in a modal, with a way back here.
              onClick={() => store.setDialog({ kind: 'profile', id: q.id })}
            >
              Query profile
            </Button>
          ) : undefined
        }
        primary={<CloseButton onClose={close} />}
      >
        <div className={styles.viewHead}>
          <span className={`${shared.mono} ${styles.qid}`}>Query {q.qid}</span>
          <StatusText status={q.status} fixes />
        </div>
        {q.why && (
          <div className={styles.reason} role="group" aria-label="Why it failed">
            <div className={styles.reasonHead}>
              <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
                Why it failed
              </Typography>
              <CopyButton text={q.why} what="the reason" />
            </div>
            <Typography variant="body-normal" color="base" noMargin className={styles.reasonText}>
              {q.why}
            </Typography>
            <div className={shared.nextStep}>
              <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
                What to try next
              </Typography>
              <Typography variant="body-normal" color="gray" noMargin>
                {queryAdvice(q.why)}
              </Typography>
            </div>
          </div>
        )}
        <div className={styles.viewFacts}>
          <Fact label={running ? 'Started' : 'Time'}>
            {friendly(at)}
            <Typography variant="footnote" color="gray-light" as="div" noMargin>
              {exactAt(q.age)}
            </Typography>
          </Fact>
          <Fact label="User">{q.user}</Fact>
          <Fact label={running ? 'Running for' : 'Time taken'}>
            <span className={shared.num}>{fmtDur(now.ms)}</span>
          </Fact>
          <Fact label="Scanned">
            <span className={shared.num}>{now.scanB ? fmtSize(now.scanB) : 'None'}</span>
          </Fact>
          <Fact label="Rows scanned">{q.scanB ? fmtRows(q.scanRows) : 'None'}</Fact>
          <Fact label="Rows returned">{running || q.status === 'Failed' ? 'None' : fmtRows(q.ret)}</Fact>
        </div>
        <div className={styles.wrapCode}>
          <CodeBlock sql wrap label="SQL statement" what="the SQL statement">
            {q.sql}
          </CodeBlock>
        </div>
        {q.status === 'Completed' && !hasProfile && (
          <Typography variant="footnote" color="gray-light" noMargin>
            No Query profile. One is kept for completed queries that ran longer than {store.profMin} seconds.
          </Typography>
        )}
        {q.status === 'Stopped' && (
          <Typography variant="footnote" color="gray-light" noMargin>
            No Query profile. One is kept only for queries that completed.
          </Typography>
        )}
      </Dialog>
    );
  }

  const run = q.status === 'Running';
  const prof = hasProf(q, store.profMin);
  const facts: [string, string][] = [
    ['Time', when(q.age)],
    ['User', q.user],
    [run ? 'Running for' : 'Time taken', fmtDur(q.ms)],
    ['Scanned', q.scanB ? fmtSize(q.scanB) : 'None'],
    ['Rows scanned', q.scanB ? fmtRows(q.scanRows) : 'None'],
    ['Rows returned', run || q.status === 'Failed' ? 'None' : fmtRows(q.ret)],
  ];

  const cancel = () => {
    store.setQueries((prev) => prev.map((x) => (x.id === id ? { ...x, status: 'Stopped' } : x)));
    setAsk(false);
    store.say('Query stopped');
  };

  const fixes = hasFixes(store.exploration);

  const left = run ? (
    fixes ? (
      // Exploration 2: one word, Stop, and the question is asked in a dialog of its own.
      <Button variant="secondary" onClick={() => store.setDialog({ kind: 'stopQuery', id: q.id, back: true })}>
        Stop query
      </Button>
    ) : ask ? (
      <Button variant="secondary" onClick={cancel}>
        Confirm cancel
      </Button>
    ) : (
      <Button variant="secondary" icon={<StopIcon />} onClick={() => setAsk(true)}>
        Cancel query
      </Button>
    )
  ) : prof ? (
    <Button
      variant="secondary"
      onClick={() => {
        close();
        store.go({ kind: 'profile', queryId: q.id });
      }}
    >
      Query profile
    </Button>
  ) : undefined;

  // Exploration 2 (blind test, round 1). The reason a query failed comes first, as text to select
  // and copy, with what to try. The time is the clock time. Copy says "Copied" and sits on the
  // heading row. The status uses the same icon as the list.
  if (fixes) {
    const at = NOW - q.age * 1000;
    return (
      <Modal
        isOpen
        onClose={close}
        title={q.status === 'Failed' ? 'Failed query' : 'Query'}
        size="large"
        footer={
          <ModalFooter
            tertiaryAction={left}
            primaryAction={
              <Button variant="primary" onClick={close}>
                Close
              </Button>
            }
          />
        }
      >
        <Vertical gap={spacing.E}>
          <div className={styles.viewHead}>
            <span className={`${shared.mono} ${styles.qid}`}>Query {q.qid}</span>
            <StatusText status={q.status} fixes />
          </div>
          {q.why && (
            <div className={styles.reason} role="group" aria-label="Why it failed">
              <div className={styles.reasonHead}>
                <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
                  Why it failed
                </Typography>
                <CopyButton text={q.why} what="the reason" />
              </div>
              <Typography variant="body-normal" color="base" noMargin className={styles.reasonText}>
                {q.why}
              </Typography>
              <div className={shared.nextStep}>
                <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
                  What to try next
                </Typography>
                <Typography variant="body-normal" color="gray" noMargin>
                  {queryAdvice(q.why)}
                </Typography>
              </div>
            </div>
          )}
          <div className={styles.viewFacts}>
            <Fact label={run ? 'Started' : 'Time'}>
              {friendly(at)}
              <Typography variant="footnote" color="gray-light" as="div" noMargin>
                {when(q.age)}
              </Typography>
            </Fact>
            {facts.slice(1).map(([label, value]) => (
              <Fact key={label} label={label}>
                {value}
              </Fact>
            ))}
          </div>
          <div className={styles.wrapCode}>
            <CodeBlock sql wrap label="SQL statement" what="the SQL statement">
              {q.sql}
            </CodeBlock>
          </div>
          {q.status === 'Completed' && !prof && (
            <Typography variant="footnote" color="gray-light" noMargin>
              No Query profile. One is kept for completed queries that ran longer than {store.profMin} seconds.
            </Typography>
          )}
          {q.status === 'Stopped' && (
            <Typography variant="footnote" color="gray-light" noMargin>
              No Query profile. One is kept only for queries that completed.
            </Typography>
          )}
        </Vertical>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen
      onClose={close}
      title="Query"
      size="large"
      footer={
        <ModalFooter
          tertiaryAction={left}
          primaryAction={
            <Button variant="primary" onClick={close}>
              Close
            </Button>
          }
        />
      }
    >
      <Vertical gap={spacing.D}>
        <div className={styles.viewHead}>
          <span className={`${shared.mono} ${styles.qid}`}>Query {q.qid}</span>
          <StatusText status={q.status} />
        </div>
        <div className={styles.viewFacts}>
          {facts.map(([label, value]) => (
            <Fact key={label} label={label}>
              {value}
            </Fact>
          ))}
        </div>
        <Vertical gap={spacing.B}>
          <Typography variant="content-label" color="base" noMargin>
            SQL statement
          </Typography>
          <div className={styles.wrapCode}>
            <Code sql onCopy={() => store.say('Copied')}>
              {q.sql}
            </Code>
          </div>
        </Vertical>
        {q.why && (
          <Vertical gap={spacing.B}>
            <Typography variant="content-label" color="base" noMargin>
              Failed reason
            </Typography>
            <div className={`${styles.wrapCode} ${styles.why}`}>
              <Code onCopy={() => store.say('Copied')}>{q.why}</Code>
            </div>
          </Vertical>
        )}
        {q.status === 'Completed' && !prof && (
          <Typography variant="footnote" color="gray-light" noMargin>
            No Query profile. It shows for queries longer than {store.profMin} seconds.
          </Typography>
        )}
      </Vertical>
    </Modal>
  );
};

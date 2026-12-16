import React from 'react';
import { Button, Link, Modal, ModalFooter, Tooltip, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import { fmtDur, fmtRows, fmtSize, friendly, NOW, when } from '../../lib/format';
import { CloseButton, CopyButton, Dialog, exactAt, Fact, Related, SourceMark, StatusText } from '../bits';
import { hasRound2 } from '../../explorations';
import { failedBefore, gap, laterSuccess } from './loadLinks';
import shared from '../shared.module.css';
import { loadAdvice } from './advice';
import styles from './queries.module.css';

/**
 * Exploration 2: one load (blind test, round 1, task 11). The reason a load failed used to show
 * only on hover over the word "Failed". Here it opens from the row: the reason as text that can be
 * selected and copied, the exact time, the table, and what to try next. There is no Retry button,
 * because loads are sent by a pipeline outside ThoughtSpot; the way back to the load instructions is here.
 */
export const LoadDetailsModal: React.FC<{ store: Store; id: number }> = ({ store, id }) => {
  const l = store.loads.find((x) => x.id === id);
  const close = () => store.setDialog(null);
  if (!l) return null;

  const table = store.table(l.table);
  const failed = l.status === 'Failed';
  const at = NOW - l.age * 1000;

  // Exploration 3 (blind test, round 2, task 11). The one dialog style. A failed load says whether
  // a later load of the same table completed, and links to it; a good load that followed a failure
  // says so too. The list's time is when the load ended, so "Started" is that time less the time
  // taken (round 2: "Failed at 2:00 AM" and "Time taken 10 m" did not add up). "Source" is the
  // table's, so it reads "Table source", apart from who sent the load.
  if (hasRound2(store.exploration)) {
    const later = failed ? laterSuccess(store.loads, l) : undefined;
    const before = failed ? undefined : failedBefore(store.loads, l);
    return (
      <Dialog
        title={failed ? 'Failed load' : 'Load details'}
        onClose={close}
        left={
          table && !table.iceberg ? (
            <Tooltip content="Opens load instructions">
              <Button variant="tertiary" onClick={() => store.setDialog({ kind: 'load', table: l.table })}>
                Load data
              </Button>
            </Tooltip>
          ) : undefined
        }
        primary={<CloseButton onClose={close} />}
      >
        <div className={styles.viewHead}>
          <Typography variant="body-normal" color="gray" as="span" noMargin>
            Load into{' '}
            {table ? (
              <Link
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  close();
                  store.go({ kind: 'table', id: l.table, tab: 'columns' });
                }}
              >
                {l.table}
              </Link>
            ) : (
              l.table
            )}
          </Typography>
          <StatusText status={l.status} fixes />
        </div>

        {failed && (
          <div className={styles.reason} role="group" aria-label="Why it failed">
            <div className={styles.reasonHead}>
              <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
                Why it failed
              </Typography>
              <CopyButton text={l.why} what="the reason" />
            </div>
            <Typography variant="body-normal" color="base" noMargin className={styles.reasonText}>
              {l.why}
            </Typography>
            <div className={shared.nextStep}>
              <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
                What to try next
              </Typography>
              <Typography variant="body-normal" color="gray" noMargin>
                {loadAdvice(l.why)}
              </Typography>
            </div>
          </div>
        )}

        {failed &&
          (later ? (
            <Related
              tone="success"
              message={`${l.table} was loaded again since. A load from ${later.user} completed ${gap(l.age - later.age)} later, at ${friendly(NOW - later.age * 1000)}, with ${fmtRows(later.rows)} rows.`}
              linkText="View that load"
              onLink={() => store.setDialog({ kind: 'loadDetails', id: later.id })}
            />
          ) : (
            <Related message={`No load of ${l.table} has completed since this one failed.`} />
          ))}
        {before && <Related message={`The load of ${l.table} before this one failed, ${gap(before.age - l.age)} earlier.`} linkText="See why" onLink={() => store.setDialog({ kind: 'loadDetails', id: before.id })} />}

        <div className={shared.detailFacts}>
          <Fact label="Started">
            {friendly(at - l.ms)}
            <Typography variant="footnote" color="gray-light" as="div" noMargin>
              {exactAt(l.age + l.ms / 1000)}
            </Typography>
          </Fact>
          <Fact label={failed ? 'Failed at' : 'Finished at'}>
            {friendly(at)}
            <Typography variant="footnote" color="gray-light" as="div" noMargin>
              {exactAt(l.age)}
            </Typography>
          </Fact>
          <Fact label="Time taken">{fmtDur(l.ms)}</Fact>
          <Fact label="Sent by">{l.user}</Fact>
          <Fact label="Rows loaded">{failed ? 'None' : fmtRows(l.rows)}</Fact>
          <Fact label={failed ? 'Data received' : 'Size'}>{fmtSize(l.bytes)}</Fact>
          <Fact label="Table source">
            {table ? (
              <span className={shared.source}>
                <SourceMark name={table.source} generic />
                {table.source}
              </span>
            ) : (
              'Table no longer exists'
            )}
          </Fact>
        </div>
      </Dialog>
    );
  }

  return (
    <Modal
      isOpen
      onClose={close}
      title={failed ? 'Failed load' : 'Load details'}
      size="M2"
      footer={
        <ModalFooter
          tertiaryAction={
            table && !table.iceberg ? (
              <Button variant="tertiary" onClick={() => store.setDialog({ kind: 'load', table: l.table })}>
                Load data
              </Button>
            ) : undefined
          }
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
          <Typography variant="body-normal" color="gray" as="span" noMargin>
            Load into{' '}
            {table ? (
              <Link
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  close();
                  store.go({ kind: 'table', id: l.table, tab: 'columns' });
                }}
              >
                {l.table}
              </Link>
            ) : (
              l.table
            )}
          </Typography>
          <StatusText status={l.status} fixes />
        </div>

        {failed && (
          <div className={styles.reason} role="group" aria-label="Why it failed">
            <div className={styles.reasonHead}>
              <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
                Why it failed
              </Typography>
              <CopyButton text={l.why} what="the reason" />
            </div>
            <Typography variant="body-normal" color="base" noMargin className={styles.reasonText}>
              {l.why}
            </Typography>
            <div className={shared.nextStep}>
              <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
                What to try next
              </Typography>
              <Typography variant="body-normal" color="gray" noMargin>
                {loadAdvice(l.why)}
              </Typography>
            </div>
          </div>
        )}

        <div className={shared.detailFacts}>
          <Fact label={failed ? 'Failed at' : 'Finished at'}>
            {friendly(at)}
            <Typography variant="footnote" color="gray-light" as="div" noMargin>
              {when(l.age)}
            </Typography>
          </Fact>
          <Fact label="Sent by">{l.user}</Fact>
          <Fact label="Source">
            {table ? (
              <span className={shared.source}>
                <SourceMark name={table.source} />
                {table.source}
              </span>
            ) : (
              'Table no longer exists'
            )}
          </Fact>
          <Fact label="Rows loaded">{failed ? 'None' : fmtRows(l.rows)}</Fact>
          <Fact label={failed ? 'Data received' : 'Size'}>{fmtSize(l.bytes)}</Fact>
          <Fact label="Time taken">{fmtDur(l.ms)}</Fact>
        </div>
      </Vertical>
    </Modal>
  );
};

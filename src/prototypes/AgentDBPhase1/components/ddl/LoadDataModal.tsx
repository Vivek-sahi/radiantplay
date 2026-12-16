import React from 'react';
import { Alert, Button, Modal, ModalFooter, Tooltip, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import { DB, HOST } from '../../lib/format';
import { CloseButton, Code, CodeBlock, Dialog, Fact } from '../bits';
import { hasFixes, hasRound2 } from '../../explorations';
import styles from './ddl.module.css';

/** Step 1: a ThoughtSpot token from the trusted authentication token service. No ETL keys. */
const TOKEN = `curl -X POST "https://acme-retail.thoughtspot.cloud/api/rest/2.0/auth/token/full" \\
  -H "Content-Type: application/json" \\
  -d '{"username": "etl-service", "secret_key": "'"$TS_SECRET_KEY"'", "validity_time_in_sec": 86400}'`;

/** Step 2: Stream Load with that token. */
const load = (t: string): string => `curl -H "Authorization: Bearer $TS_TOKEN" \\
  -H "label: ${t}-$(date +%Y%m%d%H%M)" \\
  -H "format: csv" \\
  -H "column_separator: ," \\
  -H "skip_lines: 1" \\
  -H "compress_type: GZ" \\
  -H "Expect: 100-continue" \\
  -T ${t}.csv.gz \\
  "https://${HOST}:8030/api/${DB}/${t}/_stream_load"`;

/** Load data into one table: everything a loader needs. It gives instructions; it loads nothing itself. */
export const LoadDataModal: React.FC<{ store: Store; tableId: string; /** Opened straight after CREATE TABLE. */ created?: boolean }> = ({ store, tableId, created }) => {
  const fixes = hasFixes(store.exploration);
  const close = () => {
    store.setDialog(null);
    // Exploration 2: closing the dialog after CREATE TABLE lands on the new table in the list, marked.
    if (fixes && created && store.view.kind === 'agentdb' && store.table(tableId)) store.setFlash({ id: tableId, kind: 'new' });
  };
  const copied = () => store.say('Copied');
  const vals: [string, string][] = [
    ['Load host', HOST],
    ['Load port', '8030'],
    ['Database', DB],
    ['Table', tableId],
    ['Sign-in', 'ThoughtSpot token'],
  ];

  // Exploration 3 (blind test, round 2, tasks 3 and 11). Same dialog, in the one dialog style, with
  // Close like every other dialog that changes nothing. The host stays on one line; the commands
  // are one size down so the address is not broken mid-word. A line says which parts of the first
  // command are the person's own to fill in. Where the secret key comes from is not in the sources,
  // so the dialog does not say.
  if (hasRound2(store.exploration)) {
    const hasLoads = store.loads.some((l) => l.table === tableId);
    return (
      <Dialog
        title={`Load data into ${tableId}`}
        onClose={close}
        left={
          hasLoads ? (
            <Tooltip content="Opens the Loads tab">
              <Button
                variant="tertiary"
                onClick={() => {
                  store.setDialog(null);
                  store.go({ kind: 'agentdb', tab: 'loads', loadsTable: tableId });
                }}
              >
                View past loads
              </Button>
            </Tooltip>
          ) : undefined
        }
        primary={<CloseButton onClose={close} />}
      >
        {created && (
          <div className={styles.wide}>
            <Alert dismissible={false} status="success" variant="section-multiline" message={`${tableId} is created and has no rows yet. It is in the tables list. Load it now with the two steps below, or come back later with Load data on its row.`} />
          </div>
        )}
        <div className={styles.loadNote}>
          <Typography variant="body-normal" color="gray" noMargin>
            Instructions for a pipeline or a script. Nothing is loaded from this dialog: run the two commands where your data is, and the load shows on the Loads tab.
          </Typography>
        </div>
        <div className={styles.values}>
          {vals.map(([label, value], i) => (
            <div key={label} className={i === 0 ? styles.valueWide : undefined}>
              <Fact label={label}>
                <span className={styles.mono}>{value}</span>
              </Fact>
            </div>
          ))}
        </div>
        <Vertical gap={spacing.B}>
          <CodeBlock label="1. Get a ThoughtSpot token" what="the token command" wrap small>
            {TOKEN}
          </CodeBlock>
          <Typography variant="footnote" color="gray-light" noMargin>
            Put your own values in place of etl-service and $TS_SECRET_KEY: a ThoughtSpot user that can edit {tableId}, and your secret key. Neither is shown here.
          </Typography>
        </Vertical>
        <Vertical gap={spacing.B}>
          <CodeBlock label="2. Load with it" what="the load command" wrap small>
            {load(tableId)}
          </CodeBlock>
          <Typography variant="footnote" color="gray-light" noMargin>
            The example sends one gzipped CSV file, {tableId}.csv.gz. The token loads into any table its user can edit. The label names one run: send a run again with the same label and its data is not loaded twice.
          </Typography>
        </Vertical>
      </Dialog>
    );
  }

  // Exploration 2 (blind test, round 1). The name stays Load data (designer's ruling, 16 Dec); the
  // first line says this dialog explains and does not load. Copy sits on each step's heading row, not over the code, and says "Copied".
  // Long lines wrap, so the address in step 2 is not cut off.
  if (fixes) {
    return (
      <Modal
        isOpen
        onClose={close}
        title={`Load data into ${tableId}`}
        size="M2"
        footer={
          <ModalFooter
            tertiaryAction={
              store.loads.some((l) => l.table === tableId) ? (
                <Button
                  variant="tertiary"
                  onClick={() => {
                    store.setDialog(null);
                    store.go({ kind: 'agentdb', tab: 'loads', loadsTable: tableId });
                  }}
                >
                  View past loads
                </Button>
              ) : undefined
            }
            primaryAction={
              <Button variant="primary" onClick={close}>
                Done
              </Button>
            }
          />
        }
      >
        <Vertical gap={spacing.E}>
          {created && <div className={styles.wide}><Alert dismissible={false} status="success" variant="section-multiline" message={`${tableId} is created and has no rows yet. It is in the tables list. Load it now with the two steps below, or come back later with Load data on its row.`} /></div>}
          <div className={styles.loadNote}>
            <Typography variant="body-normal" color="gray" noMargin>
              Instructions for a pipeline or a script. Nothing is loaded from this dialog: run the two commands where your data is, and the load shows on the Loads tab.
            </Typography>
          </div>
          <div className={styles.values}>
            {vals.map(([label, value]) => (
              <Fact key={label} label={label}>
                <span className={styles.mono}>{value}</span>
              </Fact>
            ))}
          </div>
          <CodeBlock label="1. Get a ThoughtSpot token" what="the token command" wrap>
            {TOKEN}
          </CodeBlock>
          <CodeBlock label="2. Load with it" what="the load command" wrap>
            {load(tableId)}
          </CodeBlock>
          <Typography variant="footnote" color="gray-light" noMargin>
            The token loads into any table its user can edit. The label names one run: send a run again with the same label and its data is not loaded twice.
          </Typography>
        </Vertical>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen
      onClose={close}
      title={`Load data into ${tableId}`}
      size="M2"
      footer={
        <ModalFooter
          primaryAction={
            <Button variant="primary" onClick={close}>
              Done
            </Button>
          }
        />
      }
    >
      <Vertical gap={spacing.E}>
        {created && <Alert status="success" variant="section-multiline" message={`${tableId} is created and has no rows yet. Load data into it with the two steps below, or do it later from Load data in the tables list.`} />}
        <div className={styles.values}>
          {vals.map(([label, value]) => (
            <Fact key={label} label={label}>
              <span className={styles.mono}>{value}</span>
            </Fact>
          ))}
        </div>
        <Vertical gap={spacing.B}>
          <Typography variant="content-label-subhead" color="base" noMargin>
            1. Get a ThoughtSpot token
          </Typography>
          <Code onCopy={copied}>{TOKEN}</Code>
        </Vertical>
        <Vertical gap={spacing.B}>
          <Typography variant="content-label-subhead" color="base" noMargin>
            2. Load with it
          </Typography>
          <Code onCopy={copied}>{load(tableId)}</Code>
        </Vertical>
        <Typography variant="footnote" color="gray-light" noMargin>
          The token loads into any table its user can edit. Each run&apos;s label is new, so a retried run never loads twice.
        </Typography>
      </Vertical>
    </Modal>
  );
};

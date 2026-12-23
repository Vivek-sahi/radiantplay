import React from 'react';
import { Button, Link, Modal, ModalFooter, TextInput, Typography, Vertical } from '@/components';
import { hasFixes, hasReview, hasRound2, hasSystem } from '../../explorations';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import { MCP_URL } from '../../lib/format';
import { CloseButton, copyText, CopyButton, Dialog } from '../bits';
import styles from './ddl.module.css';

/** Example prompts to get started. Text only, not clickable. */
const TRY = ['Create an invoices table: invoice_id, customer_id, issued_on, amount.', 'Load invoices_2026.csv into it.', 'Which queries failed today, and why?'];

/** Use via MCP: the Spotter MCP server address for any MCP client. Sign-in is the ThoughtSpot login. */
/** ThoughtSpot's MCP setup guide. URL to confirm with the docs team. */
const MCP_DOCS = 'https://developers.thoughtspot.com/docs/mcp-integration';

export const McpModal: React.FC<{ store: Store }> = ({ store }) => {
  const close = () => store.setDialog(null);

  // Exploration 2 (blind test, round 1, task 8). The title and first line say this dialog explains
  // how to connect and changes nothing. Copy says "Copied". The help link opens in a new tab, so
  // the product stays open. What the agent may do and how to limit it is not in the sources, so
  // the dialog only says what is known: it signs in as the person.
  // Exploration 3 (blind test, round 2, task 8). The one dialog style, with Close. The sentence
  // that had three product names in a row is two plain ones. A ready-to-paste setup for an agent
  // needs facts the sources do not give, so the dialog says where the address goes and no more.
  if (hasRound2(store.exploration)) {
    return (
      <Dialog title="Load via MCP" onClose={close} primary={<CloseButton onClose={close} />}>
        <Typography variant="body-normal" color="gray" noMargin>
          How to connect an AI agent, such as Claude Code, so it can create, load and change tables for you. Nothing is loaded or changed from this dialog: you add the address below in the agent.
        </Typography>
        <Vertical gap={spacing.B}>
          <div className={styles.keyRow}>
            <div className={styles.keyBox}>
              <TextInput label="MCP server URL" value={MCP_URL} readOnly onFocus={(e) => e.currentTarget.select()} />
            </div>
            <CopyButton
              text={MCP_URL}
              what="the MCP server URL"
              variant="secondary"
              size="basic"
              // Exploration 5: the message says where the address goes next.
              onCopied={hasSystem(store.exploration) ? () => store.say('Copied. Paste it into your agent’s MCP settings.', { type: 'success' }) : undefined}
            />
          </div>
          <Typography variant="footnote" color="gray-light" noMargin>
            Add it in your agent as an MCP server. AgentDB is reached through ThoughtSpot’s Spotter MCP server, so this is its address. The agent signs in with your ThoughtSpot login. There is no separate key.
          </Typography>
        </Vertical>
        <Typography variant="body-normal" color="gray" noMargin>
          The steps differ from agent to agent.{' '}
          <Link href={MCP_DOCS} external target="_blank">
            Read how to connect a client to ThoughtSpot
          </Link>{' '}
          It opens in a new tab.
        </Typography>
      </Dialog>
    );
  }

  if (hasFixes(store.exploration)) {
    return (
      <Modal
        isOpen
        onClose={close}
        title="Load via MCP"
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
          <Typography variant="body-normal" color="gray" noMargin>
            How to connect an AI agent, such as Claude Code, so it can create, load and change tables for you. Nothing changes here: you add this address in the agent.
          </Typography>
          <Vertical gap={spacing.B}>
            <div className={styles.keyRow}>
              <div className={styles.keyBox}>
                <TextInput label="MCP server URL" value={MCP_URL} readOnly onFocus={(e) => e.currentTarget.select()} />
              </div>
              <CopyButton text={MCP_URL} what="the MCP server URL" variant="secondary" size="basic" />
            </div>
            <Typography variant="footnote" color="gray-light" noMargin>
              This is the Spotter MCP server. It is the one AgentDB uses. The agent signs in with your ThoughtSpot login. There is no separate key.
            </Typography>
          </Vertical>
          <Typography variant="body-normal" color="gray" noMargin>
            New to MCP?{' '}
            <Link href={MCP_DOCS} external target="_blank">
              Read how to connect a client to ThoughtSpot
            </Link>{' '}
            It opens in a new tab.
          </Typography>
        </Vertical>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen
      onClose={close}
      title="Use via MCP"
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
        <Typography variant="body-normal" color="gray" noMargin>
          Create, load and change tables from any MCP client, such as Claude Code, through the Spotter MCP server.
        </Typography>
        <Vertical gap={spacing.B}>
          <div className={styles.keyRow}>
            <div className={styles.keyBox}>
              <TextInput label="MCP server URL" value={MCP_URL} readOnly onFocus={(e) => e.currentTarget.select()} />
            </div>
            <Button
              variant="secondary"
              icon="copy"
              onClick={() => {
                copyText(MCP_URL);
                store.say('Copied');
              }}
            >
              Copy
            </Button>
          </div>
          <Typography variant="footnote" color="gray-light" noMargin>
            Sign in with your ThoughtSpot login.
          </Typography>
        </Vertical>
        {hasReview(store.exploration) ? (
          <Typography variant="body-normal" color="gray" noMargin>
            New to MCP?{' '}
            <Link href={MCP_DOCS} external>
              Read how to connect a client to ThoughtSpot
            </Link>
          </Typography>
        ) : (
          <Vertical gap={spacing.B}>
            <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
              Try
            </Typography>
            {TRY.map((p) => (
              <div key={p} className={styles.prompt}>
                <Typography variant="body-normal" color="gray" noMargin>
                  {p}
                </Typography>
              </div>
            ))}
          </Vertical>
        )}
      </Vertical>
    </Modal>
  );
};

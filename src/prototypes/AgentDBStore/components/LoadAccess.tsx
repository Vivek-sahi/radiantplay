import React, { useState } from 'react';
import { Alert, Button, Card, Horizontal, Icon, Link, Modal, ModalFooter, Select, TextInput, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import { systemColors } from '@tokens/colors';
import { LoadCredentials, StoreTable } from '../types';
import { ConfirmModal, CopyField, SectionHeader } from './primitives';
import styles from './HomePage.module.css';

const c = systemColors.light;

type ToastFn = (message: string, type?: 'success' | 'info') => void;

/** The five credential rows. Password shows in full only where `revealPassword` says so. */
const CredentialFields: React.FC<{ credentials: LoadCredentials; revealPassword: boolean; onCopied: () => void }> = ({
  credentials,
  revealPassword,
  onCopied,
}) => (
  <Vertical gap={spacing.B} className={styles.credentialRows}>
    <CopyField label="Endpoint" value={credentials.endpoint} onCopied={onCopied} />
    <CopyField label="Port" value={credentials.port} onCopied={onCopied} />
    <CopyField label="Database" value={credentials.database} onCopied={onCopied} />
    <CopyField label="Username" value={credentials.username} onCopied={onCopied} />
    <CopyField label="Password" value={credentials.password} masked={!revealPassword} onCopied={onCopied} />
  </Vertical>
);

/**
 * The empty state: a centered composition with only the credentials —
 * the store ships with load access, so landing here means "connect your ETL tool".
 */
export const LoadAccessCard: React.FC<{
  credentials: LoadCredentials | null;
  onGenerate: () => void;
  onRotate: () => void;
  onRevoke: () => void;
  toast: ToastFn;
}> = ({ credentials, onGenerate, onRotate, onRevoke, toast }) => {
  const [confirm, setConfirm] = useState<'rotate' | 'revoke' | null>(null);
  const copied = () => toast('Copied to clipboard', 'info');

  return (
    <div className={styles.emptyWrap}>
      <div className={styles.emptyGlyph}>
        <Icon name="database" size="l" color={c['content-brand']} aria-label="AgentDB" />
      </div>
      <Typography variant="modal-title" color="base" noMargin>
        Connect your ETL tool
      </Typography>

      <Card className={styles.credsCard}>
        <Vertical gap={spacing.D} className={styles.sectionBody}>
          <SectionHeader
            title="Load access"
            actions={
              credentials && !credentials.revoked ? (
                <Horizontal gap={spacing.B} align="center">
                  <Button variant="tertiary" size="small" onClick={() => setConfirm('rotate')}>
                    Rotate password
                  </Button>
                  <Button variant="tertiary" size="small" onClick={() => setConfirm('revoke')}>
                    Revoke
                  </Button>
                </Horizontal>
              ) : undefined
            }
          />

          {!credentials && (
            <Vertical gap={spacing.C} align="start">
              <Button variant="secondary" icon="key" onClick={onGenerate}>
                Generate load credentials
              </Button>
            </Vertical>
          )}

          {credentials && credentials.revoked && (
            <Vertical gap={spacing.C} align="start">
              <Alert
                status="warning"
                variant="section"
                dismissible={false}
                message="Load access is revoked. All loading is stopped; your tables and data stay."
              />
              <Button variant="secondary" icon="key" onClick={onRotate}>
                Generate new credentials
              </Button>
            </Vertical>
          )}

          {credentials && !credentials.revoked && (
            <CredentialFields credentials={credentials} revealPassword onCopied={copied} />
          )}
        </Vertical>
      </Card>

      {confirm === 'rotate' && (
        <ConfirmModal
          title="Rotate password?"
          message="Every ETL tool using these credentials will stop loading until you update it."
          confirmText="Rotate password"
          onConfirm={() => {
            setConfirm(null);
            onRotate();
          }}
          onCancel={() => setConfirm(null)}
        />
      )}

      {confirm === 'revoke' && (
        <ConfirmModal
          title="Revoke load access?"
          message="This stops all loading. Your tables and data stay."
          confirmText="Revoke"
          onConfirm={() => {
            setConfirm(null);
            onRevoke();
            toast('Load access revoked. Loading is stopped; tables and data stay.', 'info');
          }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
};

/**
 * Once tables exist, load access tucks behind a header button and opens here.
 * Password is masked; rotating reveals the new one in place (its shown-once moment).
 */
export const LoadCredentialsModal: React.FC<{
  credentials: LoadCredentials | null;
  tables: StoreTable[];
  onClose: () => void;
  onGenerate: () => void;
  onRotate: () => void;
  onRevoke: () => void;
  onS3Pull: (tableId: string) => void;
  toast: ToastFn;
}> = ({ credentials, tables, onClose, onGenerate, onRotate, onRevoke, onS3Pull, toast }) => {
  const [confirm, setConfirm] = useState<'rotate' | 'revoke' | null>(null);
  const [showS3, setShowS3] = useState(false);
  const copied = () => toast('Copied to clipboard', 'info');

  return (
    <>
      <Modal
        isOpen
        onClose={onClose}
        title="Load access"
        size="medium"
        footer={
          <ModalFooter
            tertiaryAction={
              credentials && !credentials.revoked ? (
                <Horizontal gap={spacing.B} align="center">
                  <Button variant="tertiary" size="small" onClick={() => setConfirm('rotate')}>
                    Rotate password
                  </Button>
                  <Button variant="tertiary" size="small" onClick={() => setConfirm('revoke')}>
                    Revoke
                  </Button>
                </Horizontal>
              ) : undefined
            }
            primaryAction={
              <Button variant="primary" onClick={onClose}>
                Done
              </Button>
            }
          />
        }
      >
        <Vertical gap={spacing.D}>
          {!credentials && (
            <Vertical gap={spacing.C} align="start">
              <Typography variant="body-normal" color="gray-light" noMargin>
                Your ETL tool loads data into AgentDB with these credentials — like any other destination.
              </Typography>
              <Button variant="secondary" icon="key" onClick={onGenerate}>
                Generate load credentials
              </Button>
            </Vertical>
          )}

          {credentials && credentials.revoked && (
            <Vertical gap={spacing.C} align="start">
              <Alert
                status="warning"
                variant="section"
                dismissible={false}
                message="Load access is revoked. All loading is stopped; your tables and data stay."
              />
              <Button variant="secondary" icon="key" onClick={onRotate}>
                Generate new credentials
              </Button>
            </Vertical>
          )}

          {credentials && !credentials.revoked && (
            <>
              <CredentialFields credentials={credentials} revealPassword onCopied={copied} />
              <Typography variant="footnote" color="gray-light" noMargin>
                Paste these into your ETL tool&apos;s destination settings.
              </Typography>
              <Link
                href="#"
                size="small"
                onClick={(e) => {
                  e.preventDefault();
                  setShowS3(true);
                }}
              >
                Pull files from S3 instead
              </Link>
            </>
          )}
        </Vertical>
      </Modal>

      {confirm === 'rotate' && (
        <ConfirmModal
          title="Rotate password?"
          message="Every ETL tool using these credentials will stop loading until you update it."
          confirmText="Rotate password"
          onConfirm={() => {
            setConfirm(null);
            onRotate();
          }}
          onCancel={() => setConfirm(null)}
        />
      )}

      {confirm === 'revoke' && (
        <ConfirmModal
          title="Revoke load access?"
          message="This stops all loading. Your tables and data stay."
          confirmText="Revoke"
          onConfirm={() => {
            setConfirm(null);
            onRevoke();
            toast('Load access revoked. Loading is stopped; tables and data stay.', 'info');
          }}
          onCancel={() => setConfirm(null)}
        />
      )}

      {showS3 && (
        <S3PullModal
          tables={tables}
          onClose={() => setShowS3(false)}
          onPull={(tableId, path) => {
            setShowS3(false);
            const table = tables.find((t) => t.id === tableId);
            toast(`Pulling files from ${path} into ${table?.name ?? 'the table'}. This can take a few minutes.`, 'info');
            window.setTimeout(() => onS3Pull(tableId), 2500);
          }}
        />
      )}
    </>
  );
};

/** The only load flow where the customer types something in (PRD Req 1, alternative). */
const S3PullModal: React.FC<{
  tables: StoreTable[];
  onClose: () => void;
  onPull: (tableId: string, path: string) => void;
}> = ({ tables, onClose, onPull }) => {
  const [path, setPath] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [tableId, setTableId] = useState<string>(tables[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);

  const pull = () => {
    if (!path.trim() || !path.trim().startsWith('s3://') || !accessKey.trim() || !secretKey.trim()) {
      setError("We can't reach this bucket. Check the path (it starts with s3://) and the credentials, then try again.");
      return;
    }
    onPull(tableId, path.trim());
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Pull files from S3"
      size="medium"
      footer={
        <ModalFooter
          secondaryAction={
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          }
          primaryAction={
            <Button variant="primary" onClick={pull} disabled={tables.length === 0}>
              Pull files
            </Button>
          }
        />
      }
    >
      <Vertical gap={spacing.D}>
        <Typography variant="body-normal" color="gray-light" noMargin>
          AgentDB pulls the files from your bucket into the target table. Tables must exist before loading.
        </Typography>
        {error && <Alert status="failure" variant="section" dismissible={false} message={error} />}
        {tables.length === 0 && (
          <Alert status="info" variant="section" dismissible={false} message="Create a table first — it's the load target." />
        )}
        <TextInput
          label="Bucket path"
          placeholder="s3://bucket/path/"
          value={path}
          onChange={(e) => {
            setPath(e.target.value);
            setError(null);
          }}
        />
        <Horizontal gap={spacing.C} align="start">
          <TextInput
            label="Access key"
            value={accessKey}
            onChange={(e) => {
              setAccessKey(e.target.value);
              setError(null);
            }}
          />
          <TextInput
            label="Secret key"
            value={secretKey}
            onChange={(e) => {
              setSecretKey(e.target.value);
              setError(null);
            }}
          />
        </Horizontal>
        <Select
          label="Target table"
          options={tables.map((t) => ({ id: t.id, label: t.name }))}
          value={tableId}
          onChange={(v) => setTableId(v)}
          disabled={tables.length === 0}
          placeholder={tables.length === 0 ? 'No tables yet' : undefined}
        />
      </Vertical>
    </Modal>
  );
};

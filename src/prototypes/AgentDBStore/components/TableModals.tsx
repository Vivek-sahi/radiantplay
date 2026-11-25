import React, { useState } from 'react';
import { Button, Modal, ModalFooter, TextInput, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import { StoreTable } from '../types';
import { formatBytes, formatCompact } from '../data';
import { ConfirmModal } from './primitives';

/** Truncate — "Empty table", not "Refresh", because AgentDB doesn't run loads (PRD Req 4). */
export const TruncateModal: React.FC<{ table: StoreTable; onCancel: () => void; onConfirm: () => void }> = ({
  table,
  onCancel,
  onConfirm,
}) => (
  <ConfirmModal
    title={`Empty ${table.name}?`}
    message={`This deletes ${table.rowCount > 0 ? `all ${formatCompact(table.rowCount)} rows` : 'all rows'} in ${table.name}. The table and its columns stay. Your ETL tool can reload it straight after. Anything that reads ${table.name} will show no data until you reload.`}
    confirmText="Empty table"
    onConfirm={onConfirm}
    onCancel={onCancel}
  />
);

/** Drop/truncate blocked while a load runs (PRD Req 4 error state). */
export const LoadRunningModal: React.FC<{ table: StoreTable; onClose: () => void }> = ({ table, onClose }) => (
  <Modal
    isOpen
    onClose={onClose}
    title="A load is running"
    size="small"
    footer={
      <ModalFooter
        primaryAction={
          <Button variant="primary" onClick={onClose}>
            OK
          </Button>
        }
      />
    }
  >
    <Typography variant="body-normal" color="gray-light" noMargin>
      A load is running on {table.name}. Try again when it finishes.
    </Typography>
  </Modal>
);

/** Drop — typed confirmation unlocks Delete (PRD Req 4). */
export const DropTableModal: React.FC<{ table: StoreTable; onCancel: () => void; onConfirm: () => void }> = ({
  table,
  onCancel,
  onConfirm,
}) => {
  const [typed, setTyped] = useState('');
  const match = typed.trim() === table.name;

  const message =
    table.state === 'loaded'
      ? `This permanently deletes ${table.name} (${formatCompact(table.rowCount)} rows, ${formatBytes(table.sizeBytes)}) and cannot be undone. Anything that reads it, in ThoughtSpot or elsewhere, will break.`
      : `This permanently deletes ${table.name} and cannot be undone. Anything that reads it, in ThoughtSpot or elsewhere, will break.`;

  return (
    <Modal
      isOpen
      onClose={onCancel}
      title={`Delete ${table.name}?`}
      size="medium"
      footer={
        <ModalFooter
          secondaryAction={
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          }
          primaryAction={
            <Button variant="primary" disabled={!match} onClick={onConfirm}>
              Delete table
            </Button>
          }
        />
      }
    >
      <Vertical gap={spacing.D}>
        <Typography variant="body-normal" color="gray-light" noMargin>
          {message}
        </Typography>
        <TextInput
          label={`Type ${table.name} to confirm`}
          placeholder={table.name}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
      </Vertical>
    </Modal>
  );
};

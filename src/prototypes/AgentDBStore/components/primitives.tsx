import React from 'react';
import { createPortal } from 'react-dom';
import { Toast, Typography, Horizontal, Modal, ModalFooter, Button, Icon } from '@/components';
import { spacing } from '@tokens/spacing';
import styles from './primitives.module.css';

/* Copied-and-trimmed from NearStore's primitives (own copy per the NearStore freeze rule). */

export type PillKind = 'success' | 'failure' | 'warning' | 'info' | 'neutral';

export const StatusPill: React.FC<{ kind: PillKind; label: string }> = ({ kind, label }) => (
  <span className={`${styles.pill} ${styles[kind]}`}>{label}</span>
);

// The DS Toast has no positioning of its own, so portal it to the body, pinned bottom-center.
export const FloatingToast: React.FC<{ message: string; type: 'success' | 'info'; onDismiss: () => void }> = ({
  message,
  type,
  onDismiss,
}) =>
  createPortal(
    <div className={styles.toastAnchor}>
      <Toast className={styles.toastWide} message={message} type={type} position="bottom" onDismiss={onDismiss} />
    </div>,
    document.body,
  );

// Left-aligned confirm on the standard Radiant Modal (the DS ConfirmDialog's centred
// alert layout reads inconsistently with the rest of the app).
export const ConfirmModal: React.FC<{
  title: string;
  message: React.ReactNode;
  confirmText: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ title, message, confirmText, cancelText = 'Cancel', onConfirm, onCancel }) => (
  <Modal
    isOpen
    onClose={onCancel}
    title={title}
    size="medium"
    footer={
      <ModalFooter
        secondaryAction={
          <Button variant="secondary" onClick={onCancel}>
            {cancelText}
          </Button>
        }
        primaryAction={
          <Button variant="primary" onClick={onConfirm}>
            {confirmText}
          </Button>
        }
      />
    }
  >
    <Typography variant="body-normal" color="gray-light" noMargin>
      {message}
    </Typography>
  </Modal>
);

export const SectionHeader: React.FC<{ title: string; actions?: React.ReactNode }> = ({ title, actions }) => (
  <Horizontal justify="space-between" align="center">
    <Typography variant="section-label" color="base" noMargin>
      {title}
    </Typography>
    {actions}
  </Horizontal>
);

/** Label + value + copy-to-clipboard, used for credentials and the load target. */
export const CopyField: React.FC<{ label: string; value: string; masked?: boolean; onCopied: () => void }> = ({
  label,
  value,
  masked = false,
  onCopied,
}) => (
  <Horizontal gap={spacing.C} align="center" className={styles.copyField}>
    <Typography variant="footnote" color="gray-light" noMargin className={styles.copyLabel}>
      {label}
    </Typography>
    <Typography variant="body-normal" color="base" noMargin className={styles.copyValue} ellipsis={{ rows: 1 }}>
      {masked ? '••••••••••••••••' : value}
    </Typography>
    {!masked && (
      <Button
        variant="tertiary"
        size="small"
        iconOnly
        icon="copy"
        aria-label={`Copy ${label}`}
        onClick={() => {
          void navigator.clipboard?.writeText(value);
          onCopied();
        }}
      >
        Copy
      </Button>
    )}
  </Horizontal>
);

/**
 * A control that exists only for the demo (stands in for the customer's ETL tool).
 * Dashed border + "Demo" tag so kickoff viewers never mistake it for product UI.
 */
export const DemoAction: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button type="button" className={styles.demoAction} onClick={onClick}>
    <span className={styles.demoTag}>Demo</span>
    <Icon name="sync" size="s" />
    <span>{label}</span>
  </button>
);

import React from 'react';
import { createPortal } from 'react-dom';
import { Toast, Typography, Horizontal, Vertical, Card, Modal, ModalFooter, Button, Icon, LoadingIndicator } from '@/components';
import type { IconName } from '@/components';
import { c, spacing } from '../styles';
import styles from './primitives.module.css';
import type { RunStatus } from '../types';

// ── StatusPill ────────────────────────────────────────────────────────────────
export type PillKind = 'success' | 'failure' | 'warning' | 'info' | 'neutral';

export const StatusPill: React.FC<{ kind: PillKind; label: string; icon?: IconName; compact?: boolean; asButton?: boolean }> = ({ kind, label, icon, compact, asButton }) => (
  <span className={`${styles.pill} ${styles[kind]} ${compact ? styles.compact : ''} ${asButton ? styles.asButton : ''}`}>
    {icon && <Icon name={icon} size="xs" aria-hidden />}
    {label}
  </span>
);

export function runStatusPillKind(status: RunStatus): PillKind {
  if (status === 'Success') return 'success';
  if (status === 'Error') return 'failure';
  return 'neutral'; // In progress
}

// ── StatCard ──────────────────────────────────────────────────────────────────
export const StatCard: React.FC<{ label: string; value: string; sub?: string }> = ({
  label,
  value,
  sub,
}) => (
  <Card className={styles.statCard}>
    <Vertical gap={spacing.A} className={styles.statCardBody}>
      <Typography variant="overline" color="gray-light" noMargin>
        {label}
      </Typography>
      <Typography variant="page-title" color="base" noMargin>
        {value}
      </Typography>
      {sub && (
        <Typography variant="footnote" color="gray-light" noMargin>
          {sub}
        </Typography>
      )}
    </Vertical>
  </Card>
);

// ── StatusText (11 Nov) ──────────────────────────────────────────────────────
// Radiant Object Table status: a status icon + Body Normal text, no pill (TB2). Same as the
// DataCache page table. Neutral with no icon (e.g. Purged) is plain grey text.
export const StatusText: React.FC<{ kind: PillKind; label: string }> = ({ kind, label }) => {
  // startsWith: one-line values append the time, "In progress (Just now)" (13 Nov).
  const inProgress = label === 'In progress' || label.startsWith('In progress (');
  const icon: IconName | null = kind === 'success' ? 'checkmark-circle' : kind === 'failure' ? 'cross-circle' : kind === 'warning' ? 'exclamation-point-circle' : inProgress ? 'clock' : null;
  const color = kind === 'success' ? c['content-success'] : kind === 'failure' ? c['content-failure'] : kind === 'warning' ? c['content-warning'] : c['content-secondary'];
  // In progress (Vivek, 11 Nov: animate it): the Radiant Contextual spinner (Figma "Contextual",
  // also called Spinner) — rotates 1s linear, brand blue, 16px — in place of the static clock.
  const spinning = inProgress;
  return (
    <Horizontal gap={spacing.B} align="center">
      {spinning ? <span className={styles.statusSpinner}><LoadingIndicator.Contextual size="s" /></span> : icon && <Icon name={icon} size="m" color={color} />}
      <Typography variant="body-normal" color={icon ? 'base' : 'gray-light'} as="span" noMargin>{label}</Typography>
    </Horizontal>
  );
};

// ── KpiCard (11 Nov) ─────────────────────────────────────────────────────────
// The DataCache page tile = the Usage page KPI card: title (Content Label 16/24), description
// under it (Body Normal 14/20 grey, line kept when empty), value (Page Title 24/32).
export const KpiCard: React.FC<{ label: string; value: string; sub?: string }> = ({ label, value, sub }) => (
  <Card className={styles.kpiCard}>
    <Vertical gap={0} className={styles.kpiBody}>
      <Typography variant="content-label" color="base" noMargin>{label}</Typography>
      <Typography variant="body-normal" color="gray-light" noMargin ellipsis={{ rows: 1 }} className={styles.kpiDesc}>{sub ?? ''}</Typography>
      <div className={styles.kpiValue}>
        <Typography variant="page-title" color="base" as="span" noMargin>{value}</Typography>
      </div>
    </Vertical>
  </Card>
);

// ── FloatingToast ───────────────────────────────────────────────────────────
// The DS Toast has no positioning of its own (the position-* classes only swap
// the animation), so we portal it to the body and pin it bottom-center.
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

// ── KeyValue (label → value rows) ───────────────────────────────────────────────
// `dark` (11 Nov): label in Content/Primary, as product AI settings and the Figma Indexing
// settings (X3ujZgEUp9NvxeF2aldeDt 325:21216, "Text & Icon/Default") — not grey.
export const KeyValue: React.FC<{ label: string; children: React.ReactNode; dark?: boolean }> = ({ label, children, dark = false }) => (
  <Horizontal align="start" gap={spacing.D} className={`${styles.keyValueRow} ${dark ? styles.keyValueRowSpaced : ''}`}>
    <div className={styles.keyValueLabel}>
      <Typography variant="body-normal" color={dark ? 'base' : 'gray-light'} noMargin>
        {label}
      </Typography>
    </div>
    <div className={styles.keyValueValue}>{children}</div>
  </Horizontal>
);

// ── SectionHeader ──────────────────────────────────────────────────────────────
// `actionsGap` (11 Nov): Radiant new uses 8px between the actions, as the page header
// ("Edit model" → "…"); the old gap was 20px.
export const SectionHeader: React.FC<{ title: string; actions?: React.ReactNode; size?: 'default' | 'small'; actionsGap?: number }> = ({ title, actions, size = 'default', actionsGap = spacing.E }) => (
  <Horizontal justify="space-between" align="center" className={styles.sectionHeader}>
    <Typography variant={size === 'small' ? 'content-label' : 'section-label'} color="base" noMargin>
      {title}
    </Typography>
    {actions && <Horizontal gap={actionsGap} align="center">{actions}</Horizontal>}
  </Horizontal>
);

// ── ConfirmModal ────────────────────────────────────────────────────────────
// Left-aligned confirm dialog on the standard Radiant Modal. The DS ConfirmDialog
// is a centred "alert" pattern (top coloured icon, centred text/buttons) that reads
// inconsistently with the rest of Data Cache, so purge/disable use this instead.
export const ConfirmModal: React.FC<{
  title: string;
  message: React.ReactNode;
  confirmText: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** CD1 (11 Nov): Figma M1 (394px) for confirmations; off = the legacy 480px (gear Original). */
  radiant?: boolean;
}> = ({ title, message, confirmText, cancelText = 'Cancel', onConfirm, onCancel, radiant = false }) => (
  <Modal
    isOpen
    onClose={onCancel}
    title={title}
    size={radiant ? 'M1' : 'medium'}
    footer={
      <ModalFooter
        secondaryAction={<Button variant="secondary" onClick={onCancel}>{cancelText}</Button>}
        primaryAction={<Button variant="primary" onClick={onConfirm}>{confirmText}</Button>}
      />
    }
  >
    {/* Body text dark in Radiant new (product confirm, e.g. "Save changes to Answer?"). */}
    <Typography variant="body-normal" color={radiant ? 'base' : 'gray-light'} noMargin>
      {message}
    </Typography>
  </Modal>
);

import React from 'react';
import { Button, Link, Typography } from '@/components';
import styles from './flow.module.css';

export type FlowAction = { label: string; onClick: () => void; disabled?: boolean };

/** The title bar of a full-window flow: an optional flow name over the step's title. */
export const FlowHeader: React.FC<{ eyebrow?: string; title: string }> = ({ eyebrow, title }) => (
  <header className={styles.header}>
    {eyebrow && (
      <Typography variant="body-normal" color="gray" noMargin>
        {eyebrow}
      </Typography>
    )}
    <Typography variant="page-title" as="h1" noMargin>
      {title}
    </Typography>
  </header>
);

/**
 * The foot of a full-window flow, as ThoughtSpot has it today (Upload CSV, Create connection):
 * a segmented progress bar, then Cancel on the left as a link and Back / Next on the right.
 * Radiant's WizardHeader puts these at the top, so this is laid out here from Radiant pieces.
 */
export const FlowFooter: React.FC<{
  totalSteps: number;
  /** Segments filled, counting from 1. */
  currentStep: number;
  onCancel: () => void;
  cancelDisabled?: boolean;
  /** Exploration 2: no Cancel, for a step where the work is done and there is nothing left to cancel. */
  hideCancel?: boolean;
  /** Exploration 2: one more quiet button, left of `secondary`. */
  extra?: FlowAction;
  /** The quieter button, left of the primary one. Back, usually. */
  secondary?: FlowAction;
  primary?: FlowAction;
}> = ({ totalSteps, currentStep, onCancel, cancelDisabled, hideCancel, extra, secondary, primary }) => (
  <footer className={styles.footer}>
    <div className={styles.progress} role="progressbar" aria-valuemin={1} aria-valuemax={totalSteps} aria-valuenow={Math.min(Math.max(currentStep, 1), totalSteps)} aria-label={`Step ${currentStep} of ${totalSteps}`}>
      {Array.from({ length: totalSteps }, (_, i) => (
        <span key={i} className={[styles.segment, i < currentStep && styles.segmentDone].filter(Boolean).join(' ')} />
      ))}
    </div>
    <div className={styles.row}>
      {hideCancel ? (
        <span />
      ) : (
      <Link
        href="#"
        disabled={cancelDisabled}
        onClick={(e) => {
          e.preventDefault();
          if (!cancelDisabled) onCancel();
        }}
      >
        Cancel
      </Link>
      )}
      <div className={styles.buttons}>
        {extra && (
          <Button variant="secondary" onClick={extra.onClick} disabled={extra.disabled}>
            {extra.label}
          </Button>
        )}
        {secondary && (
          <Button variant="secondary" onClick={secondary.onClick} disabled={secondary.disabled}>
            {secondary.label}
          </Button>
        )}
        {primary && (
          <Button variant="primary" onClick={primary.onClick} disabled={primary.disabled}>
            {primary.label}
          </Button>
        )}
      </div>
    </div>
  </footer>
);

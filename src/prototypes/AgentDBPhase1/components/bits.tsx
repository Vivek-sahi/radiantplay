import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Icon, Modal, ModalFooter, Tooltip, Typography, Vertical } from '@/components';
import type { IconName } from '@/components';
import { sysVar } from '@tokens/colors';
import { spacing } from '@tokens/spacing';
import { ago, exact, friendly, NOW } from '../lib/format';
import styles from './shared.module.css';

/** A label over its value. */
export const Fact: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className={styles.fact}>
    <Typography variant="footnote" color="gray-light" noMargin>
      {label}
    </Typography>
    <Typography variant="body-normal" color="base" as="div" noMargin>
      {children}
    </Typography>
  </div>
);

const KW = /^(?:CREATE|TABLE|IF|NOT|EXISTS|ALTER|DROP|ADD|COLUMN|MODIFY|RENAME|INDEX|USING|INVERTED|UNIQUE|DUPLICATE|AGGREGATE|KEY|AUTO|PARTITION|BY|RANGE|LIST|DISTRIBUTED|HASH|RANDOM|BUCKETS|PROPERTIES|ENGINE|COMMENT|DEFAULT|NULL|VALUES|LESS|THAN|SELECT|FROM|WHERE|GROUP|ORDER|JOIN|ON|AND|OR|AS|LIMIT|AFTER|FIRST)$/i;
const TY = /^(?:BIGINT|INT|INTEGER|SMALLINT|TINYINT|LARGEINT|DOUBLE|FLOAT|DECIMAL|BOOLEAN|BOOL|DATE|DATETIME|TIMESTAMP|VARCHAR|CHAR|STRING|TEXT|JSON|VARIANT)$/i;

/** SQL with syntax highlighting, as the PM prototype colours it. Render inside a <pre> or <code>. */
export const Sql: React.FC<{ children: string }> = ({ children: src }) => {
  const re = /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\\]|\\.)*'?)|(`[^`]*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|([\s\S])/g;
  const out: React.ReactNode[] = [];
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(src))) {
    const k = i++;
    if (m[1]) out.push(<span key={k} className={styles.cmt}>{m[1]}</span>);
    else if (m[2]) out.push(<span key={k} className={styles.str}>{m[2]}</span>);
    else if (m[3]) out.push(m[3]);
    else if (m[4]) out.push(<span key={k} className={styles.numLit}>{m[4]}</span>);
    else if (m[5]) {
      const w = m[5];
      if (KW.test(w)) out.push(<span key={k} className={styles.kw}>{w}</span>);
      else if (TY.test(w)) out.push(<span key={k} className={styles.ty}>{w}</span>);
      else if (src[re.lastIndex] === '(') out.push(<span key={k} className={styles.fn}>{w}</span>);
      else out.push(w);
    } else out.push(m[6]);
  }
  return <>{out}</>;
};

/**
 * Exploration 2: a Copy button that says so. It reads "Copied" for a moment, in place, so the
 * person does not have to look for a message elsewhere (blind test, round 1: Copy gave no feedback).
 * It keeps one width, so nothing beside it moves.
 */
export const CopyButton: React.FC<{ text: string; what?: string; variant?: 'secondary' | 'tertiary'; size?: 'small' | 'basic'; onCopied?: () => void }> = ({ text, what, variant = 'tertiary', size = 'small', onCopied }) => {
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <span className={size === 'small' ? styles.copySmall : styles.copyBasic}>
      <Button
        variant={variant}
        size={size}
        fullWidth
        icon={done ? 'checkmark' : 'copy'}
        aria-label={done ? 'Copied' : what ? `Copy ${what}` : 'Copy'}
        onClick={() => {
          copyText(text);
          onCopied?.();
          setDone(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setDone(false), 2000);
        }}
      >
        {done ? 'Copied' : 'Copy'}
      </Button>
      <span className={styles.srOnly} role="status">
        {done ? 'Copied' : ''}
      </span>
    </span>
  );
};

/**
 * Exploration 2: code under its own heading row, with Copy on that row and not over the code
 * (blind test, round 1: Copy covered the end of the first line). `wrap` breaks long lines so
 * nothing is cut off at the right.
 */
export const CodeBlock: React.FC<{ children: string; label?: React.ReactNode; what?: string; sql?: boolean; wrap?: boolean; copy?: boolean; onCopied?: () => void; /** Exploration 3: one size down, for long commands in a dialog. */ small?: boolean }> = ({ children, label, what, sql, wrap, copy = true, onCopied, small }) => (
  <div className={styles.codeStack}>
    {(label || copy) && (
      <div className={styles.codeHead}>
        <span className={styles.codeLabel}>{label}</span>
        {copy && <CopyButton text={children} what={what} onCopied={onCopied} />}
      </div>
    )}
    <pre className={[styles.codeBlock, styles.codePlain, wrap && styles.codeWrap, small && styles.codeSmall].filter(Boolean).join(' ')} tabIndex={0}>
      {sql ? <Sql>{children}</Sql> : children}
    </pre>
  </div>
);

/** Code to read or copy: SQL, DDL, a load command. `sql` turns highlighting on. */
export const Code: React.FC<{ children: string; onCopy?: () => void; sql?: boolean }> = ({ children, onCopy, sql }) => (
  <div className={styles.codeCard}>
    {onCopy && (
      <div className={styles.codeCopy}>
        <Button
          variant="tertiary"
          size="small"
          icon="copy"
          onClick={() => {
            navigator.clipboard?.writeText(children).catch(() => undefined);
            onCopy();
          }}
        >
          Copy
        </Button>
      </div>
    )}
    <pre className={styles.codeBlock}>{sql ? <Sql>{children}</Sql> : children}</pre>
  </div>
);

type Tone = 'success' | 'failure' | 'info' | 'neutral' | 'warning';
const TONE: Record<string, Tone> = {
  Completed: 'success',
  Complete: 'success',
  On: 'success',
  Failed: 'failure',
  /** Round 4: a load that wrote some rows and rejected others. */
  'Partly loaded': 'warning',
  Running: 'info',
  'Building index': 'info',
  Stopped: 'neutral',
  Off: 'neutral',
};

/** Exploration 2: the icon for a status that is not simply good or bad. */
const STATUS_ICON: Record<string, IconName> = { Running: 'clock', 'Building index': 'clock', Stopped: 'cross-circle', Off: 'cross-circle' };

const TONE_ICON: Record<Tone, { name: IconName; color: string }> = {
  success: { name: 'checkmark-circle', color: sysVar('content-success') },
  failure: { name: 'cross-circle', color: sysVar('content-failure') },
  info: { name: 'info-circle', color: sysVar('content-information') },
  neutral: { name: 'info-circle', color: sysVar('content-tertiary') },
  warning: { name: 'exclamation-point-circle', color: sysVar('content-warning') },
};

/**
 * Exploration 2: the one status style, used on every screen. A Radiant Icon and text, as the Tables
 * list already showed semantic search. It replaces the hand-drawn dot (StatusText without `fixes`).
 */
export const Status: React.FC<{
  tone: Tone;
  label: React.ReactNode;
  icon?: IconName;
  tip?: string;
  quiet?: boolean;
  /**
   * Exploration 3: the status can be reached with the keyboard, so its reason shows on focus as
   * well as on hover, and is read out with the status (blind test, round 2: no reason was found).
   */
  focusable?: boolean;
}> = ({ tone, label, icon, tip, quiet, focusable }) => {
  const t = TONE_ICON[tone];
  const reach = !!(focusable && tip);
  const node = (
    <span className={reach ? `${styles.status} ${styles.statusFocus}` : styles.status} tabIndex={reach ? 0 : undefined} role={reach ? 'group' : undefined} aria-label={reach ? `${String(label)}. ${tip}` : undefined}>
      <Icon name={icon ?? t.name} size="s" color={t.color} aria-hidden />
      <Typography variant="body-normal" color={quiet ? 'gray' : 'base'} as="span" noMargin>
        {label}
      </Typography>
    </span>
  );
  return tip ? (
    <Tooltip content={tip} maxWidth={360}>
      {node}
    </Tooltip>
  ) : (
    node
  );
};

/** v7 writes a running query's status as "In progress" (the filter still says Running). */
const LABEL: Record<string, string> = { Running: 'In progress' };

/**
 * A status as a coloured dot and its label. `title` shows in a Radiant Tooltip (failure reasons).
 * Gap: Radiant has no status indicator (Chip and Token are for attributes, measures and filters).
 */
export const StatusText: React.FC<{ status: string; title?: string; /** Exploration 2: a Radiant Icon in place of the dot. */ fixes?: boolean }> = ({ status, title, fixes }) => {
  if (fixes) return <Status tone={TONE[status] ?? 'neutral'} label={LABEL[status] ?? status} tip={title} icon={STATUS_ICON[status]} />;
  const node = (
    <span className={styles.status}>
      <span className={`${styles.dot} ${styles[TONE[status] ?? 'neutral']}`} aria-hidden />
      <Typography variant="body-normal" color="base" as="span" noMargin>
        {LABEL[status] ?? status}
      </Typography>
    </span>
  );
  return title ? (
    <Tooltip content={title} maxWidth={360}>
      {node}
    </Tooltip>
  ) : (
    node
  );
};

/** Text with a Radiant Tooltip over it: the exact time behind "2 hours ago", a reason, and so on. */
export const Hint: React.FC<{ tip: string; children: React.ReactNode }> = ({ tip, children }) => (
  <Tooltip content={tip}>
    <span>{children}</span>
  </Tooltip>
);

/**
 * Exploration 2: a time as the clock time first ("Today, 8:43 AM") with how long ago under it.
 * Blind test, round 1: "this morning" and "last night" could not be checked from "2 hours ago".
 * `age` is seconds before the prototype clock.
 */
export const When: React.FC<{ age: number }> = ({ age }) => (
  <span className={styles.twoLine}>
    <Typography variant="body-normal" color="base" as="span" noMargin className={styles.num}>
      {friendly(NOW - age * 1000)}
    </Typography>
    <Typography variant="footnote" color="gray-light" as="span" noMargin>
      {ago(age)}
    </Typography>
  </span>
);

/** Logos Radiant Play ships, by source name as AgentDB and Connections write it. */
const LOGOS: Record<string, string> = {
  Snowflake: '/logos/snowflake.svg',
  Databricks: '/logos/databricks.svg',
  BigQuery: '/logos/bigquery.svg',
  'Google BigQuery': '/logos/bigquery.svg',
  Redshift: '/logos/redshift.svg',
  'Amazon Redshift': '/logos/redshift.svg',
  Postgres: '/logos/postgres.svg',
  PostgreSQL: '/logos/postgres.svg',
  'Azure Synapse': '/logos/azure.svg',
  ThoughtSpot: '/logos/thoughtspot.svg',
};
/** Sources with no logo that still have an obvious Radiant icon. */
const SOURCE_ICONS: Record<string, IconName> = { CSV: 'doc', Iceberg: 'database', AgentDB: 'database', Unspecified: 'table' };

/**
 * Exploration 2: one mark for a source, used in AgentDB and in Connections alike (blind test,
 * round 1: letter tiles in one, logos in the other). The logo where Radiant Play ships one; if not,
 * the same quiet tile with a Radiant icon or the first letter.
 */
export const SourceMark: React.FC<{ name: string; size?: 's' | 'm' | 'l'; /** Exploration 3: a source with no logo and no icon of its own shows a plain data icon, never a letter. */ generic?: boolean }> = ({ name, size = 's', generic }) => {
  const box = size === 'l' ? styles.markL : size === 'm' ? styles.markM : styles.markS;
  if (LOGOS[name]) return <img className={`${styles.markLogo} ${box}`} src={LOGOS[name]} alt="" />;
  const icon = SOURCE_ICONS[name] ?? (generic ? 'database' : undefined);
  return (
    <span className={`${styles.markTile} ${box}`} aria-hidden>
      {icon ? <Icon name={icon} size={size === 'l' ? 'l' : size === 'm' ? 's' : 'xs'} /> : name.charAt(0).toUpperCase()}
    </span>
  );
};

/** Copies text and reports it. */
export const copyText = (text: string): void => {
  navigator.clipboard?.writeText(text).catch(() => undefined);
};

/** Exploration 3: an exact time, to the second, with the month as a word. `age` is seconds before the prototype clock. */
export const exactAt = (age: number): string => exact(NOW - age * 1000);

/**
 * Exploration 3: the one dialog (blind test, round 2: three dialog styles were counted). Every
 * dialog is a Radiant Modal with a title bar, a body with one spacing, and a Radiant ModalFooter:
 * a quiet action at the left, then the secondary and the primary button at the right. A dialog that
 * changes nothing has one button, Close. Confirmations are M1, everything else M2.
 */
export const Dialog: React.FC<{
  title: string;
  onClose: () => void;
  size?: 'M1' | 'M2';
  /** A quiet action at the left of the footer: a Radiant Button, tertiary. */
  left?: React.ReactNode;
  secondary?: React.ReactNode;
  primary: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, onClose, size = 'M2', left, secondary, primary, children }) => (
  <Modal isOpen onClose={onClose} title={title} size={size} footer={<ModalFooter tertiaryAction={left} secondaryAction={secondary} primaryAction={primary} />}>
    <Vertical gap={spacing.E}>{children}</Vertical>
  </Modal>
);

/** Exploration 3: the one button of a dialog that changes nothing. */
export const CloseButton: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Button variant="primary" onClick={onClose}>
    Close
  </Button>
);

/**
 * Exploration 3: a line that points from one thing to a related one (a failed load to the load that
 * followed it). A Radiant Alert, with its own link, let run the width of the dialog.
 */
export const Related: React.FC<{ tone?: 'success' | 'info'; message: string; linkText?: string; onLink?: () => void }> = ({ tone = 'info', message, linkText, onLink }) => (
  <div className={styles.wideAlert}>
    <Alert dismissible={false} status={tone} variant="section-multiline" message={message} linkText={linkText} onLinkClick={onLink} />
  </div>
);

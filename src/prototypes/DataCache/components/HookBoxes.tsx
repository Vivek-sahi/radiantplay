import React, { useState } from 'react';
import { Card, Slider, TextInput, Typography, Horizontal, Vertical } from '@/components';
import { spacing } from '../styles';
import styles from './HookBoxes.module.css';
import { computeEstimate, estimateBasis, formatRowsFull, usdRange, usdRangeYr } from '../utils';
import type { EstimateInputs, Plan } from '../types';

/** Which box the Caching tab hook shows under the title. Switched from the gear. */
export type HookBoxStyle = 'original' | 'receipt' | 'calculator';
export const HOOK_BOX_OPTIONS: { id: HookBoxStyle; label: string }[] = [
  { id: 'original', label: 'Original · the PM’s layout' },
  { id: 'receipt', label: 'Receipt' },
  { id: 'calculator', label: 'Calculator' },
];

const BOX_TITLE = 'Estimated cost savings';

const Line: React.FC<{ label: string; sub?: string; value: React.ReactNode; total?: boolean; valueColor?: 'base' | 'success' }> = ({ label, sub, value, total, valueColor = 'base' }) => (
  <Horizontal justify="space-between" align="start" gap={spacing.D} className={`${styles.line} ${total ? styles.total : ''}`}>
    <Vertical gap={0}>
      <Typography variant="content-label" color="base" noMargin>{label}</Typography>
      {sub && <Typography variant="footnote" color="gray-light" noMargin>{sub}</Typography>}
    </Vertical>
    <Typography variant={total ? 'content-label' : 'body-normal'} color={valueColor} as="span" noMargin className={styles.value}>{value}</Typography>
  </Horizontal>
);

/**
 * The receipt (set 1, option 5, with Vivek's change of 4 Nov): start, subtract,
 * remainder, total with the rate as its subtext. Read-only: no inputs, no Edit.
 */
/** The receipt's lines alone, for the box and for the org-level modal on the Data Cache page. */
export const ReceiptLines: React.FC<{ inputs: EstimateInputs; plan: Plan; scope?: string }> = ({ inputs, plan, scope }) => {
  const r = computeEstimate(inputs, plan);
  const fromCache = inputs.queriesPerMonth - r.stillReaching;
  return (
    <Vertical gap={0}>
      <Line label="Warehouse queries a month today" sub={scope} value={formatRowsFull(inputs.queriesPerMonth)} />
      <Line label="Answered from the cache instead" value={`−${formatRowsFull(fromCache)}`} valueColor="success" />
      <Line label="Still on the warehouse" sub="Data outside the cache window" value={formatRowsFull(r.stillReaching)} />
      <Line
        label="Estimated saving a year"
        sub={`At $${inputs.ratePerQuery} per warehouse query, with up to ${inputs.hitPct}% of queries served from cache`}
        value={usdRange(r.savingPerYear)}
        total
        valueColor="success"
      />
    </Vertical>
  );
};

export const ReceiptBox: React.FC<{ inputs: EstimateInputs; plan: Plan }> = ({ inputs, plan }) => (
  <Card className={styles.card}>
    <Vertical gap={spacing.C} className={styles.cardBody}>
      <Typography variant="section-label" color="base" as="h3" noMargin>{BOX_TITLE}</Typography>
      <ReceiptLines inputs={inputs} plan={plan} />
    </Vertical>
  </Card>
);

/**
 * The calculator (set 2, option B, with Vivek's order of 4 Nov): the result first,
 * then the inputs in place: warehouse queries, cost per query, share served from
 * cache. Every change recomputes and is kept on the model.
 */
/** The three inputs of the calculator, as rows. Used by the box and by the Data Cache banner. */
export const CalculatorInputs: React.FC<{
  inputs: EstimateInputs;
  onChange: (next: EstimateInputs) => void;
  queriesHelp?: string;
  /** The first input's label: per model on the Caching tab, org-wide on the Data Cache page. */
  queriesLabel?: string;
  /** `rows` (the box): label left, field right, one under another. `row` (the banner): the three side by side, label above field.
   *  `form` (the page's estimate modal, 11 Nov): Radiant Form — label line "Label (helper)" above each full-width field (Figma 25110:47073). */
  layout?: 'rows' | 'row' | 'form' | 'settings';
  /** `form` only: fields fill the width instead of the 320 column. */
  fullWidth?: boolean;
}> = ({ inputs, onChange, queriesHelp = 'Last 30 days', queriesLabel = 'Warehouse compute hours a month', layout = 'rows', fullWidth = false }) => {
  const [draft, setDraft] = useState({ q: formatRowsFull(inputs.hoursPerMonth), rate: String(inputs.ratePerHour) });
  const commit = (k: 'q' | 'rate', raw: string) => {
    setDraft((d) => ({ ...d, [k]: raw }));
    const n = Number(raw.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(n) || raw.trim() === '') return;
    onChange(k === 'q' ? { ...inputs, hoursPerMonth: Math.max(0, Math.round(n)) } : { ...inputs, ratePerHour: Math.max(0, n) });
  };
  if (layout === 'settings') {
    // Settings rows (11 Nov): Radiant 3.0 Figma "User Profile" template (25110:99343) + the
    // product's Downloads & Schedules setting — one row per setting split by dividers (not boxed), label (Content Label
    // 16/24) with its description (Body Normal 14/20 grey) on the left, the control 320px on the right.
    const row = (label: string, help: string | undefined, control: React.ReactNode) => (
      <div className={styles.settingRow}>
        <Vertical gap={spacing.A} className={styles.settingText}>
          <Typography variant="content-label" color="base" noMargin>{label}</Typography>
          {help && <Typography variant="body-normal" color="gray-light" noMargin>{help}</Typography>}
        </Vertical>
        <div className={styles.settingControl}>{control}</div>
      </div>
    );
    return (
      <Vertical gap={0} className={styles.settingRows}>
        {row(queriesLabel, queriesHelp, (
          <TextInput
            value={draft.q}
            readOnly /* Vivek, 12 Nov: compute hours come from usage; not editable */
            onChange={(e) => commit('q', e.target.value)}
            onBlur={() => setDraft((d) => ({ ...d, q: formatRowsFull(inputs.hoursPerMonth) }))}
            inputMode="numeric"
            aria-label={queriesLabel}
          />
        ))}
        {row('Warehouse cost per compute hour ($)', undefined, (
          <TextInput value={draft.rate} onChange={(e) => commit('rate', e.target.value)} inputMode="decimal" aria-label="Warehouse cost per compute hour ($)" />
        ))}
        {row('Queries served from cache', 'Most models reach 80 to 90%', (
          <Horizontal gap={spacing.C} align="center">
            <div className={styles.slider}>
              <Slider value={inputs.hitPct} min={0} max={100} step={5} onChange={(v) => onChange({ ...inputs, hitPct: v })} aria-label="Queries served from cache" />
            </div>
            <Typography variant="body-normal" color="base" as="span" noMargin className={styles.pct}>{inputs.hitPct}%</Typography>
          </Horizontal>
        ))}
      </Vertical>
    );
  }
  if (layout === 'form') {
    // M2 modal, fields in one narrow column (Vivek, 11 Nov). Label and helper stack (his call,
    // a step away from Figma Form's one-line "Label (helper)"). Label = Body Normal 14/20 —
    // Figma Form uses Footnote 12/18, he found it too small; product Share uses ~14. Helper 12/18 grey.
    const labelBlock = (label: string, help?: string) => (
      <Vertical gap={0}>
        <Typography variant="body-normal" color="base" noMargin>{label}</Typography>
        {help && <Typography variant="footnote" color="gray-light" noMargin>{help}</Typography>}
      </Vertical>
    );
    return (
      <Vertical gap={spacing.D} className={fullWidth ? undefined : styles.formColumn}>
        <Vertical gap={spacing.A}>
          {labelBlock(queriesLabel, queriesHelp)}
          <TextInput
            value={draft.q}
            readOnly /* Vivek, 12 Nov: compute hours come from usage; not editable */
            onChange={(e) => commit('q', e.target.value)}
            onBlur={() => setDraft((d) => ({ ...d, q: formatRowsFull(inputs.hoursPerMonth) }))}
            inputMode="numeric"
            aria-label={queriesLabel}
          />
        </Vertical>
        <Vertical gap={spacing.A}>
          {labelBlock('Warehouse cost per compute hour ($)')}
          <TextInput value={draft.rate} onChange={(e) => commit('rate', e.target.value)} inputMode="decimal" aria-label="Warehouse cost per compute hour ($)" />
        </Vertical>
        <Vertical gap={spacing.A}>
          <Horizontal justify="space-between" align="start" gap={spacing.C}>
            {labelBlock('Queries served from cache', 'Most models reach 80 to 90%')}
            <Typography variant="body-normal" color="base" as="span" noMargin>{inputs.hitPct}%</Typography>
          </Horizontal>
          <Slider value={inputs.hitPct} min={0} max={100} step={5} onChange={(v) => onChange({ ...inputs, hitPct: v })} aria-label="Queries served from cache" />
        </Vertical>
      </Vertical>
    );
  }
  if (layout === 'row') {
    return (
      <Horizontal gap={spacing.F} align="end" wrap className={styles.knobRow}>
        <Vertical gap={spacing.A} className={styles.knob}>
          <Typography variant="content-label" color="base" noMargin>{queriesLabel}</Typography>
          <TextInput
            value={draft.q}
            readOnly /* Vivek, 12 Nov: compute hours come from usage; not editable */
            onChange={(e) => commit('q', e.target.value)}
            onBlur={() => setDraft((d) => ({ ...d, q: formatRowsFull(inputs.hoursPerMonth) }))}
            inputMode="numeric"
            aria-label={queriesLabel}
          />
        </Vertical>
        <Vertical gap={spacing.A} className={styles.knob}>
          <Typography variant="content-label" color="base" noMargin>Warehouse cost per compute hour ($)</Typography>
          <TextInput value={draft.rate} onChange={(e) => commit('rate', e.target.value)} inputMode="decimal" aria-label="Warehouse cost per compute hour ($)" />
        </Vertical>
        <Vertical gap={spacing.A} className={styles.knobWide}>
          <Typography variant="content-label" color="base" noMargin>Queries served from cache</Typography>
          <Horizontal gap={spacing.C} align="center" className={styles.knobSlider}>
            <div className={styles.slider}>
              <Slider value={inputs.hitPct} min={0} max={100} step={5} onChange={(v) => onChange({ ...inputs, hitPct: v })} aria-label="Queries served from cache" />
            </div>
            <Typography variant="body-normal" color="base" as="span" noMargin className={styles.pct}>{inputs.hitPct}%</Typography>
          </Horizontal>
        </Vertical>
      </Horizontal>
    );
  }
  return (
    <Vertical gap={0}>
      <Horizontal justify="space-between" align="center" gap={spacing.D} className={styles.line}>
        <Vertical gap={0}>
          <Typography variant="content-label" color="base" noMargin>{queriesLabel}</Typography>
          <Typography variant="footnote" color="gray-light" noMargin>{queriesHelp}</Typography>
        </Vertical>
        <div className={styles.field}>
          <TextInput
            value={draft.q}
            readOnly /* Vivek, 12 Nov: compute hours come from usage; not editable */
            onChange={(e) => commit('q', e.target.value)}
            onBlur={() => setDraft((d) => ({ ...d, q: formatRowsFull(inputs.hoursPerMonth) }))}
            inputMode="numeric"
            aria-label={queriesLabel}
          />
        </div>
      </Horizontal>
      <Horizontal justify="space-between" align="center" gap={spacing.D} className={styles.line}>
        <Typography variant="content-label" color="base" noMargin>Warehouse cost per compute hour ($)</Typography>
        <div className={styles.field}>
          <TextInput value={draft.rate} onChange={(e) => commit('rate', e.target.value)} inputMode="decimal" aria-label="Warehouse cost per compute hour ($)" />
        </div>
      </Horizontal>
      <Horizontal justify="space-between" align="center" gap={spacing.D} className={styles.line}>
        <Vertical gap={0}>
          <Typography variant="content-label" color="base" noMargin>Queries served from cache</Typography>
          <Typography variant="footnote" color="gray-light" noMargin>Most models reach 80 to 90%</Typography>
        </Vertical>
        <Horizontal gap={spacing.C} align="center" className={styles.field}>
          <div className={styles.slider}>
            <Slider value={inputs.hitPct} min={0} max={100} step={5} onChange={(v) => onChange({ ...inputs, hitPct: v })} aria-label="Queries served from cache" />
          </div>
          <Typography variant="body-normal" color="base" as="span" noMargin className={styles.pct}>{inputs.hitPct}%</Typography>
        </Horizontal>
      </Horizontal>
    </Vertical>
  );
};

export const CalculatorBox: React.FC<{ inputs: EstimateInputs; plan: Plan; onChange: (next: EstimateInputs) => void; radiant?: boolean; settings?: boolean }> = ({ inputs, plan, onChange, radiant = false, settings = false }) => {
  const r = computeEstimate(inputs, plan);
  if (settings) {
    // Settings-rows option (11 Nov): the card is a settings section — On Base, header + divider,
    // white rows inside (Figma User Profile template "Collapsable card"; product Downloads & Schedules).
    return (
      <div className={styles.settingsSection}>
        <div className={styles.settingsHeader}>
          <Typography variant="section-label" color="base" as="h3" noMargin>{BOX_TITLE}</Typography>
        </div>
        <Vertical gap={0} className={styles.settingsBody}>
          {/* The answer on the promo surface (Vivek, 11 Nov: "highlight it slightly"), as in the estimate modal. */}
          <div className={`${styles.promoResult} ${styles.figureBox}`}>
            <Vertical gap={spacing.A}>
              <Typography variant="page-title" color="accent" as="span" noMargin>{usdRangeYr(r.savingPerYear)}</Typography>
              <Typography variant="body-normal" color="gray-light" noMargin>{estimateBasis(inputs)}</Typography>
            </Vertical>
          </div>
          <CalculatorInputs inputs={inputs} onChange={onChange} queriesLabel="Warehouse compute hours on this model" layout="settings" />
          <Typography variant="body-normal" color="gray-light" noMargin className={styles.settingsFoot}>Caching this model uses ~{formatRowsFull(r.cacheHours)} of your {formatRowsFull(plan.freeHours)} compute hours</Typography>
        </Vertical>
      </div>
    );
  }
  return (
    <Card className={styles.card}>
      <Vertical gap={radiant ? spacing.D : spacing.C} className={radiant ? styles.cardBodyRadiant : styles.cardBody}>
        {/* Radiant pass (11 Nov): card title Content Label 16/24; the answer on the promo surface in
            blue (as the estimate modal); Form fields with labels above (14/20, helper 12/18 under), in the modal's 320px column. */}
        <Typography variant={radiant ? 'content-label' : 'section-label'} color="base" as="h3" noMargin>{BOX_TITLE}</Typography>
        <Vertical gap={spacing.A} className={radiant ? styles.promoResult : styles.result}>
          <Typography variant="page-title" color={radiant ? 'accent' : 'success'} as="span" noMargin>{usdRangeYr(r.savingPerYear)}</Typography>
          <Typography variant="footnote" color="gray-light" noMargin>{estimateBasis(inputs)}</Typography>
        </Vertical>
        <CalculatorInputs inputs={inputs} onChange={onChange} queriesLabel="Warehouse compute hours on this model" layout={radiant ? 'form' : 'rows'} />
        {/* The bridge (5 Nov): the model's compute hours against the plan's, live from input 1 (1:1). */}
        <Typography variant="footnote" color="gray-light" noMargin>Caching this model uses ~{formatRowsFull(r.cacheHours)} of your {formatRowsFull(plan.freeHours)} compute hours</Typography>
      </Vertical>
    </Card>
  );
};

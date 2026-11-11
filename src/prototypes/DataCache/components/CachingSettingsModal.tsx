import React, { useMemo, useState } from 'react';
import {
  Modal,
  ModalFooter,
  Select,
  SegmentedControl,
  Checkbox,
  TextInput,
  Tooltip,
  Button,
  Link,
  Icon,
  Typography,
  Horizontal,
  Vertical,
} from '@/components';
import { c, spacing } from '../styles';
import styles from './CachingSettingsModal.module.css';
import type {
  CacheWindow,
  DataModel,
  Frequency,
  Schedule,
  TableCacheSetting,
  Weekday,
  WindowMonths,
} from '../types';

export interface CacheConfigDraft {
  window: CacheWindow;
  schedule: Schedule;
  tableSettings: TableCacheSetting[];
  /** Enable flow only: cache immediately on save, or wait for the first scheduled run. */
  alsoCacheNow?: boolean;
}

const FREQ_OPTIONS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, h) => ({ id: String(h), label: String(h).padStart(2, '0') }));
const MINUTE_OPTIONS = [0, 15, 30, 45].map((m) => ({ id: String(m), label: String(m).padStart(2, '0') }));
const MONTHS_OPTIONS: { id: string; label: string }[] = [1, 3, 6, 13].map((m) => ({
  id: String(m),
  label: `Last ${m} months`,
}));

const WEEKDAYS: Weekday[] = ['M', 'T', 'W', 'Th', 'F', 'Sa', 'S'];

/* Radiant pass (11 Nov): settings rows, as the Caching tab's "Radiant new" calculator —
   Figma "User Profile" template (25110:99343) + product Downloads & Schedules: label
   (Content Label 16/24) with its description (Body Normal 14/20 grey) left, control right,
   24px between settings, no dividers (Vivek, 11 Nov). Controls at the Figma field size (32px, Input group
   25110:47078). M2 width. The pre-pass modal lives in CachingSettingsModalOriginal.tsx. */
const SettingRow: React.FC<{ title: string; help?: string; children: React.ReactNode; align?: 'center' | 'start' }> = ({ title, help, children, align = 'start' }) => (
  <div className={`${styles.row} ${align === 'center' ? styles.rowCenter : ''}`}>
    <Vertical gap={spacing.A} className={styles.rowText}>
      <Typography variant="content-label" color="base" noMargin>{title}</Typography>
      {help && <Typography variant="body-normal" color="gray-light" noMargin>{help}</Typography>}
    </Vertical>
    <div className={styles.rowControl}>{children}</div>
  </div>
);

const Connector: React.FC<{ children: string }> = ({ children }) => (
  <Typography variant="body-normal" color="gray-light" as="span" noMargin>
    {children}
  </Typography>
);

export const CachingSettingsModal: React.FC<{
  model: DataModel;
  initial?: CacheConfigDraft;
  isEdit?: boolean;
  onClose: () => void;
  onSave: (draft: CacheConfigDraft) => void;
}> = ({ model, initial, isEdit = false, onClose, onSave }) => {
  const defaultTableSettings: TableCacheSetting[] = useMemo(
    () =>
      initial?.tableSettings ??
      model.tables.map((t) => ({ tableId: t.id, mode: 'full_table' as const })),
    [initial, model.tables],
  );

  const [window, setWindow] = useState<CacheWindow>(initial?.window ?? 'full');
  const [schedule, setSchedule] = useState<Schedule>(
    initial?.schedule ?? { frequency: 'daily', hour: 9, minute: 0, excludeWeekends: true, timezone: 'Asia/Calcutta' },
  );
  const [tableSettings, setTableSettings] = useState<TableCacheSetting[]>(defaultTableSettings);
  // Default: cache now when first enabling; leave unchecked when editing an
  // existing cache (edits apply on the next scheduled run unless opted in).
  const [alsoCacheNow, setAlsoCacheNow] = useState(!isEdit);

  const updateTable = (tableId: string, patch: Partial<TableCacheSetting>) =>
    setTableSettings((prev) => prev.map((ts) => (ts.tableId === tableId ? { ...ts, ...patch } : ts)));

  const toggleWeekday = (day: Weekday) =>
    setSchedule((s) => {
      const cur = s.weekdays ?? [];
      return { ...s, weekdays: cur.includes(day) ? cur.filter((d) => d !== day) : [...cur, day] };
    });

  const handleSave = () => onSave({ window, schedule, tableSettings, alsoCacheNow });

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Caching settings"
      size="M3" /* Vivek, 11 Nov: M2 broke the Custom rows; wider modal, controls keep their widths */
      footer={
        <ModalFooter
          secondaryAction={
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          }
          primaryAction={
            <Button variant="primary" onClick={handleSave}>
              Save
            </Button>
          }
        />
      }
    >
      <Vertical gap={spacing.D} /* 16px between settings, as the product (Vivek, 12 Nov) */>
        <SettingRow title="Cache scope" help="Cache the whole model, or set a time window per table.">
          <div className={styles.selectField}>
            <Select
              fullWidth
              options={[
                { id: 'full', label: 'Full model' },
                { id: 'custom', label: 'Custom' },
              ]}
              value={window}
              onChange={(v) => setWindow(v as CacheWindow)}
              aria-label="Cache scope"
            />
          </div>
        </SettingRow>

        {/* Per-table settings (custom only): full width under the scope row. No table icons,
            sentence-case header (Object Table header style), Figma-size controls. */}
        {window === 'custom' && (
          <Vertical gap={spacing.C} className={styles.block}>
            <Vertical gap={spacing.A}>
              <Typography variant="content-label" color="base" noMargin>Custom settings</Typography>
              <Typography variant="body-normal" color="gray-light" noMargin>
                Set how much history each table caches. Everything older is queried live directly from source.
              </Typography>
            </Vertical>
            <div>
              <div className={`${styles.tableGrid} ${styles.tableHead}`}>
                <Typography variant="footnote" color="gray-light" noMargin>Table</Typography>
                <Horizontal gap={spacing.A} align="center">
                  <Typography variant="footnote" color="gray-light" noMargin>Cache setting</Typography>
                  <Tooltip
                    maxWidth={300}
                    content="“Time window” caches only recent data (e.g. the last 13 months) in ThoughtSpot; anything older is queried live directly from source. Changing a table's window re-caches it on the next run and drops the old snapshot."
                  >
                    <span className={styles.helpTrigger}>
                      <Icon name="info-circle" size="s" color={c['content-secondary']} />
                    </span>
                  </Tooltip>
                </Horizontal>
              </div>
              {model.tables.map((t) => {
                const ts = tableSettings.find((x) => x.tableId === t.id)!;
                const dateCols = t.columns.filter((col) => col.type === 'date');
                const noDate = dateCols.length === 0;
                return (
                  <div key={t.id} className={`${styles.tableGrid} ${styles.tableRow}`}>
                    <Typography variant="body-normal" color="base" noMargin>{t.name}</Typography>
                    <Horizontal gap={spacing.C} align="center" wrap>
                      <SegmentedControl
                        options={[
                          { id: 'full_table', label: 'All history' },
                          { id: 'window', label: 'Time window', disabled: noDate },
                        ]}
                        value={ts.mode}
                        onChange={(v) =>
                          updateTable(t.id, {
                            mode: v as TableCacheSetting['mode'],
                            windowMonths: v === 'window' ? ts.windowMonths ?? 13 : undefined,
                            referenceColumnId: v === 'window' ? (ts.referenceColumnId ?? dateCols[0]?.id) : undefined,
                          })
                        }
                        aria-label={`Cache mode for ${t.name}`}
                      />
                      {noDate ? (
                        <Typography variant="body-normal" color="gray-light" noMargin>
                          No date column — caches all history
                        </Typography>
                      ) : ts.mode === 'window' ? (
                        <>
                          <div className={styles.selectFieldWide}>
                          <Select
                            fullWidth
                            options={MONTHS_OPTIONS}
                            value={String(ts.windowMonths ?? 13)}
                            onChange={(v) => updateTable(t.id, { windowMonths: Number(v) as WindowMonths })}
                            aria-label={`Window length for ${t.name}`}
                          />
                          </div>
                          <div className={styles.selectField}>
                          <Select
                            fullWidth
                            options={dateCols.map((col) => ({ id: col.id, label: col.name }))}
                            value={ts.referenceColumnId}
                            onChange={(v) => updateTable(t.id, { referenceColumnId: v })}
                            placeholder="Select column"
                            aria-label={`Reference column for ${t.name}`}
                          />
                          </div>
                        </>
                      ) : null}
                    </Horizontal>
                  </div>
                );
              })}
            </div>
          </Vertical>
        )}

        <SettingRow title="Refresh frequency" help="How often should the cache be refreshed.">
          <Vertical gap={spacing.C}>
            <Horizontal gap={spacing.B} align="center" wrap>
              <div className={styles.selectField}>
              <Select
                fullWidth
                options={FREQ_OPTIONS}
                value={schedule.frequency}
                onChange={(v) =>
                  setSchedule((s) => {
                    const frequency = v as Frequency;
                    return {
                      ...s,
                      frequency,
                      weekdays: frequency === 'weekly' ? s.weekdays ?? ['M'] : s.weekdays,
                      monthDays: frequency === 'monthly' ? s.monthDays ?? '1' : s.monthDays,
                    };
                  })
                }
                aria-label="Frequency"
              />
              </div>
              <Connector>at</Connector>
              <Select
                options={HOUR_OPTIONS}
                value={String(schedule.hour)}
                onChange={(v) => setSchedule((s) => ({ ...s, hour: Number(v) }))}
                aria-label="Hour"
              />
              <Connector>:</Connector>
              <Select
                options={MINUTE_OPTIONS}
                value={String(schedule.minute)}
                onChange={(v) => setSchedule((s) => ({ ...s, minute: Number(v) }))}
                aria-label="Minute"
              />
              <Connector>hours</Connector>
            </Horizontal>
            {schedule.frequency === 'daily' && (
              <Checkbox
                checked={schedule.excludeWeekends}
                onChange={(checked) => setSchedule((s) => ({ ...s, excludeWeekends: checked }))}
                label="Exclude weekends"
                showLabel
              />
            )}
            {schedule.frequency === 'weekly' && (
              <Horizontal gap={spacing.A} wrap>
                {WEEKDAYS.map((d) => {
                  const on = (schedule.weekdays ?? []).includes(d);
                  return (
                    <button key={d} type="button" onClick={() => toggleWeekday(d)} className={`${styles.dayChip} ${on ? styles.dayChipOn : ''}`} aria-pressed={on}>
                      {d}
                    </button>
                  );
                })}
              </Horizontal>
            )}
            {schedule.frequency === 'monthly' && (
              <Vertical gap={spacing.A} className={styles.monthlyInput}>
                <TextInput
                  value={schedule.monthDays ?? ''}
                  onChange={(e) => setSchedule((s) => ({ ...s, monthDays: e.target.value }))}
                  placeholder="e.g. 1,10,20"
                />
                <Typography variant="footnote" color="gray-light" noMargin>
                  Enter dates separated by comma e.g. 2,5,10…
                </Typography>
              </Vertical>
            )}
            <div>
              <Link href="#" onClick={(e) => e.preventDefault()}>
                {schedule.timezone}
              </Link>
            </div>
          </Vertical>
        </SettingRow>

        {/* "Also cache now" — create flow only. Checkbox and copy exactly as before the
            Radiant pass (Vivek, 11 Nov). In edit, settings save and the cache updates on the
            next scheduled run (or via Refresh cache). */}
        {!isEdit && (
          <Vertical gap={spacing.A} className={styles.block}>
            <Checkbox
              checked={alsoCacheNow}
              onChange={setAlsoCacheNow}
              label="Also cache now"
              showLabel
            />
            {/* Helper line removed (Vivek, 11 Nov). Original keeps it. */}
          </Vertical>
        )}

        {/* All-columns disclaimer — create flow only. */}
        {!isEdit && (
          <Horizontal align="center" gap={spacing.B} className={styles.disclaimer}>
            <Icon name="info-circle" size="s" color={c['content-secondary']} />
            <Typography variant="body-normal" color="gray-light" noMargin>
              Caching includes every column in a table, even those not used in this model.
            </Typography>
          </Horizontal>
        )}
      </Vertical>
    </Modal>
  );
};

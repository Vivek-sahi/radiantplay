import React, { useEffect, useRef, useState } from 'react';
import { LimitBanner, type Limit } from './LimitBanner';
import {
  Table,
  Alert,
  Button,
  Link,
  Icon,
  NoData,
  ActionMenu,
  ActionMenuItem,
  Typography,
  Horizontal,
  Vertical,
} from '@/components';
import type { TableColumn } from '@/components';
import { KeyValue, SectionHeader, StatCard, KpiCard, StatusText, FloatingToast, StatusPill, runStatusPillKind, ConfirmModal } from './primitives';
import { CachingSettingsModal, type CacheConfigDraft } from './CachingSettingsModal';
import { CachingSettingsModalOriginal } from './CachingSettingsModalOriginal';
import { RunHistoryModal } from './RunHistoryModal';

export type ReadingOrder = 'before';
export const READING_ORDERS: { id: ReadingOrder; label: string }[] = [
  { id: 'before', label: 'A · Original order' },
];
import { CachingHook } from './CachingHook';
import type { HookBoxStyle } from './HookBoxes';
import type { HeroStyle, HookLayout, HookBackground, AnimationStyle, IconStyle } from './CachingHook';
import { spacing } from '../styles';
import styles from './CachingTab.module.css';
import { formatRowsFull, formatSizeMB, scheduleDetail, scheduleLabel, windowMonthsLabel } from '../utils';
import type { CacheRun, CacheState, DataModel, Plan, TableCacheSetting, TableRunResult, WindowMonths } from '../types';

const REBUILD_MS = 6000; // simulated cache build time

// ── cache stat computation ────────────────────────────────────────────────────
const monthsFactor = (m?: WindowMonths) => (m ? Math.min(1, m / 24) : 1);

function computeStats(model: DataModel, draft: CacheConfigDraft) {
  const settings: TableCacheSetting[] =
    draft.window === 'custom' ? draft.tableSettings : model.tables.map((t) => ({ tableId: t.id, mode: 'full_table' }));
  let sizeMB = 0;
  let rows = 0;
  const tableResults: TableRunResult[] = model.tables.map((t) => {
    const ts = settings.find((s) => s.tableId === t.id);
    const windowed = ts?.mode === 'window';
    const factor = windowed ? monthsFactor(ts?.windowMonths) : 1;
    const r = Math.round(t.rowCount * factor);
    const mb = Math.max(1, Math.round((t.rowCount * factor) / 8000));
    sizeMB += mb;
    rows += r;
    return {
      tableId: t.id,
      status: 'Success',
      rows: r,
      sizeMB: mb,
      durationSec: 20 + Math.round(r / 250_000),
      windowApplied: windowed ? windowMonthsLabel(ts!.windowMonths!) : 'All history',
    };
  });
  return { sizeMB, rows, tableResults };
}

let runSeq = 1000;
const nextRunId = () => `nr-${(runSeq += 1)}`;
const pct = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

// ── Caching tab ─────────────────────────────────────────────────────────────
export const CachingTab: React.FC<{
  model: DataModel;
  onChange: (next: DataModel) => void;
  plan: Plan;
  enabled: boolean;
  limit: Limit;
  onLearnMore: () => void;
  autoOpenSettings?: boolean;
  boxStyle: HookBoxStyle;
  hero: HeroStyle;
  animation: AnimationStyle;
  icon: IconStyle;
  layout: HookLayout;
  background: HookBackground;
  /** Gear (11 Nov): the Caching settings modal — Radiant new, or the pre-pass Original. */
  settingsLook?: 'new' | 'original';
  /** Gear (11 Nov): the cached (filled) state — Radiant new, or the pre-pass Original. */
  filledLook?: 'new' | 'original';
  /** Gear (11 Nov): Cache settings reading order — before (config first), status (Last run leads),
   *  summary (one status line, then settings), columns (health left, config right). */
  readingOrder?: ReadingOrder;
  /** One-line values (Abhinav, 13 Nov): the second line moves into the value in brackets. */
  oneLine?: boolean;
  /** Gear (11 Nov): Cache settings buttons — small (24, as references) or basic (32, the next size). */
  sectionButtons?: 'small' | 'basic';
}> = ({ model, onChange, plan, enabled, limit, onLearnMore, autoOpenSettings, boxStyle, hero, animation, icon, layout, background, settingsLook = 'new', filledLook = 'new', readingOrder = 'before', sectionButtons = 'basic', oneLine = false }) => {
  const rn = filledLook === 'new';
  const SettingsModal = settingsLook === 'original' ? CachingSettingsModalOriginal : CachingSettingsModal;
  const [modalOpen, setModalOpen] = useState(!!autoOpenSettings && !model.cache);
  const [modalIsEdit, setModalIsEdit] = useState(false);
  const [confirm, setConfirm] = useState<null | 'purge' | 'disable'>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const timerRef = useRef<number | null>(null);

  // Latest model, so a caching timer that fires later flips the right run.
  const modelRef = useRef(model);
  useEffect(() => { modelRef.current = model; }, [model]);

  // No clear on unmount: the build keeps going when you leave the tab, so the run still
  // finishes (it got stuck at In progress when you went back to the Data Cache page).

  const cache = model.cache;

  // ── mutations ──
  // Caching is async and can take minutes — it never blocks the screen. We add an
  // "In progress" run to run history + a toast, then flip that run to Success when
  // the (simulated) build finishes. The latest model is read from modelRef so the
  // completion lands on the right run even if state changed meanwhile.
  const completeRun = (runId: string, stats: ReturnType<typeof computeStats>) => {
    const m = modelRef.current;
    if (!m.cache) return;
    onChange({
      ...m,
      cache: {
        ...m.cache,
        status: 'cached',
        cacheSizeMB: stats.sizeMB,
        rowCount: stats.rows,
        lastRunStatus: 'Success',
        runs: m.cache.runs.map((r) =>
          r.id === runId
            ? { ...r, endTime: 'Just now', rows: stats.rows, status: 'Success', tableResults: stats.tableResults }
            : r,
        ),
      },
    });
    setToast({ message: 'Your model is now cached', type: 'success' });
  };

  const startRun = (
    runType: CacheRun['runType'],
    draft: CacheConfigDraft,
    baseCache: CacheState,
    startMessage: string,
  ) => {
    const stats = computeStats(model, draft);
    const runId = nextRunId();
    const inProgress: CacheRun = { id: runId, runType, startTime: 'Just now', status: 'In progress', tableResults: [] };
    onChange({
      ...model,
      cache: {
        ...baseCache,
        status: 'cached',
        cacheSizeMB: stats.sizeMB,
        rowCount: stats.rows,
        lastRunStatus: 'In progress',
        runs: [inProgress, ...baseCache.runs],
      },
    });
    setToast({ message: startMessage, type: 'info' });
    timerRef.current = window.setTimeout(() => completeRun(runId, stats), REBUILD_MS);
  };

  const applyConfig = (draft: CacheConfigDraft, isEdit: boolean) => {
    const baseCache: CacheState = {
      status: 'cached',
      window: draft.window,
      tableSettings: draft.window === 'custom' ? draft.tableSettings : undefined,
      schedule: draft.schedule,
      cacheSizeMB: 0,
      rowCount: 0,
      nextRunAt: 'Tomorrow, 9:00 AM',
      lastRunStatus: 'Success',
      runs: isEdit && cache ? cache.runs : [],
      analytics: isEdit ? cache?.analytics : undefined,
    };

    // "Also cache now" unchecked → don't rebuild now.
    if (draft.alsoCacheNow === false) {
      if (isEdit && cache) {
        // Keep the existing snapshot; the new settings apply on the next scheduled run.
        onChange({
          ...model,
          cache: {
            ...cache,
            window: draft.window,
            tableSettings: draft.window === 'custom' ? draft.tableSettings : undefined,
            schedule: draft.schedule,
          },
        });
        setToast({ message: 'Your settings have been updated. Run Refresh cache to update the cached data.', type: 'info' });
      } else {
        // Enable, schedule-only → pending first run.
        onChange({ ...model, cache: { ...baseCache, lastRunStatus: 'In progress', runs: [] } });
        setToast({ message: 'Caching enabled. The first run follows your schedule.', type: 'info' });
      }
      return;
    }

    startRun(
      isEdit ? 'Config change' : 'Scheduled',
      draft,
      baseCache,
      'Caching is in progress. You can check caching status in run history.',
    );
  };

  const doRefresh = () => {
    if (!cache) return;
    const draft: CacheConfigDraft = {
      window: cache.window,
      schedule: cache.schedule,
      tableSettings: cache.tableSettings ?? model.tables.map((t) => ({ tableId: t.id, mode: 'full_table' })),
    };
    startRun('Ad-hoc', draft, cache, 'Caching is in progress. You can check caching status in run history.');
  };

  // Manual "check status" next to the in-progress pill — re-reads the run without a
  // page reload. The async build is simulated here, so checking resolves it.
  const refreshRunStatus = () => {
    if (!cache) return;
    const inProgress = cache.runs.find((r) => r.status === 'In progress');
    if (!inProgress) return;
    if (timerRef.current) { window.clearTimeout(timerRef.current); timerRef.current = null; }
    const draft: CacheConfigDraft = {
      window: cache.window,
      schedule: cache.schedule,
      tableSettings: cache.tableSettings ?? model.tables.map((t) => ({ tableId: t.id, mode: 'full_table' })),
    };
    completeRun(inProgress.id, computeStats(model, draft));
  };

  const purgeCache = () => {
    if (!cache) return;
    onChange({ ...model, cache: { ...cache, status: 'purged', cacheSizeMB: 0, rowCount: 0 } });
    setConfirm(null);
    setToast({ message: 'Cached snapshot is purged. The next cache runs on your schedule.', type: 'info' });
  };

  const disableCache = () => {
    onChange({ ...model, cache: undefined });
    setConfirm(null);
    setToast({ message: 'Caching has been disabled on this model.', type: 'info' });
  };

  const handleSaveConfig = (draft: CacheConfigDraft, isEdit: boolean) => {
    setModalOpen(false);
    applyConfig(draft, isEdit);
  };

  // ── not cacheable (Cacheability API says no) — distinct from "not cached yet" ──
  if (model.cacheability && !model.cacheability.cacheable) {
    return (
      <NoData
        className={styles.emptyState}
        illustration={<img src="/data-cache/empty-state.svg" alt="" width={140} height={118} />}
        title="Caching isn't available on this model"
        description={model.cacheability.reason}
        action={<Link href="#" onClick={(e) => { e.preventDefault(); onLearnMore(); }}>Learn more about caching</Link>}
      />
    );
  }

  // ── not cached yet — the PLG hook (the reference's benefit layout, 2 Nov) ──
  if (!cache) {
    return (
      <>
        {limit !== 'none' && <div className={styles.limitBanner}><LimitBanner limit={limit} plan={plan} /></div>}
        <CachingHook
          model={model}
          plan={plan}
          enabled={enabled}
          blocked={limit !== 'none'}
          onCache={() => { setModalIsEdit(false); setModalOpen(true); }}
          onLearnMore={onLearnMore}
          onEstimate={(estimate) => onChange({ ...model, estimate })}
          boxStyle={boxStyle}
          hero={hero}
          animation={animation}
          icon={icon}
          layout={layout}
          background={background}
        />
        {modalOpen && (
          <SettingsModal model={model} isEdit={false} onClose={() => setModalOpen(false)} onSave={(d) => handleSaveConfig(d, false)} />
        )}
        {toast && <FloatingToast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
      </>
    );
  }

  // ── 5b: cached ──
  const purged = cache.status === 'purged';
  // Hours used up (Vivek, 12 Nov): "the next run cannot happen". Next scheduled run reads Paused,
  // with when it resumes under it; Refresh cache is off too (a manual run is a run). Words are placeholders.
  const hoursOut = limit === 'hours';
  const nextRunCell = hoursOut && oneLine ? (
    <StatusText kind="warning" label="Paused (resumes 1 Dec)" />
  ) : hoursOut ? (
    <Vertical gap={0}>
      <StatusText kind="warning" label="Paused" />
      <div className={styles.secondLine}>
        <Typography variant="footnote" color="gray-light" noMargin>Resumes 1 Dec</Typography>
      </div>
    </Vertical>
  ) : cache.nextRunAt;
  const paused = cache.status === 'paused';
  const pendingFirstRun = cache.status === 'cached' && cache.runs.length === 0;
  const editDraft: CacheConfigDraft = {
    window: cache.window,
    schedule: cache.schedule,
    tableSettings: cache.tableSettings ?? model.tables.map((t) => ({ tableId: t.id, mode: 'full_table' })),
  };

  const settingsSummary: TableColumn<TableCacheSetting>[] = [
    { key: 'table', label: 'Table', render: (_v, row) => model.tables.find((t) => t.id === row.tableId)?.name ?? row.tableId },
    { key: 'setting', label: 'Cached', render: (_v, row) => (row.mode === 'full_table' ? 'All history' : windowMonthsLabel(row.windowMonths!)) },
    {
      key: 'ref',
      label: 'Reference column',
      render: (_v, row) =>
        row.mode === 'window'
          ? model.tables.find((t) => t.id === row.tableId)?.columns.find((col) => col.id === row.referenceColumnId)?.name ?? '—'
          : '—',
    },
  ];

  return (
    <>
      <Vertical gap={spacing.H}>
        <LimitBanner limit={limit} plan={plan} />
        {/* Paused = warning (model changed → serving live); failure = error. Two
            distinct patterns. Purge feedback is a toast, not a persistent alert. */}
        {paused ? (
          <Alert
            status="warning"
            variant="page"
            dismissible={false}
            message="This model changed after it was last cached, so the cached data is out of date — queries are running live directly from source until it's rebuilt."
            buttonText="Refresh now"
            onButtonClick={doRefresh}
          />
        ) : null}

        {/* Cache Settings */}
        <Vertical gap={spacing.C}>
          <SectionHeader
            title="Cache settings"
            size="small"
            actionsGap={rn ? spacing.B : undefined}
            actions={
              <>
                <Button variant="secondary" size={sectionButtons} icon="clock" className={rn ? styles.historyButton : undefined} onClick={() => setShowHistory(true)}>
                  View run history
                </Button>
                <div className={rn ? styles.cacheMenu : styles.menuWrap}>
                <ActionMenu
                  placement="bottom-end"
                  trigger={<Button variant={sectionButtons === 'basic' ? 'tertiary' : 'secondary'} size={sectionButtons} icon="more" iconOnly aria-label="More cache actions">More</Button>}
                >
                  {/* MN2/MN4 (11 Nov): Radiant menus are text only, no red item (Figma Menu 25110:47828,
                      Buttons 25131:85873). Original keeps the icons and the red Disable. */}
                  <ActionMenuItem label="Edit cache settings" icon={rn ? undefined : <Icon name="pencil" size="s" />} onClick={() => { setModalIsEdit(true); setModalOpen(true); }} />
                  <ActionMenuItem label="Refresh cache" icon={rn ? undefined : <Icon name="refresh" size="s" />} onClick={doRefresh} disabled={hoursOut} />
                  <ActionMenuItem label="Purge current cache" icon={rn ? undefined : <Icon name="eye-undo" size="s" />} onClick={() => setConfirm('purge')} disabled={purged} />
                  <ActionMenuItem label="Disable cache" icon={rn ? undefined : <Icon name="trash-can" size="s" />} destructive={!rn} onClick={() => setConfirm('disable')} />
                </ActionMenu>
                </div>
              </>
            }
          />
          <div>
            {rn && readingOrder === 'before' ? (
              // A (Vivek, 11 Nov): the original order — only Last run changes to two lines
              // (status + View details, then the time in grey).
              <>
            <KeyValue dark={rn} label="Cache scope">{cache.window === 'full' ? 'Full model' : 'Custom'}</KeyValue>
            <KeyValue dark={rn} label="Refresh frequency">
              {oneLine ? (
                <span>{scheduleLabel(cache.schedule)}{scheduleDetail(cache.schedule) ? ` (${scheduleDetail(cache.schedule)!.charAt(0).toLowerCase()}${scheduleDetail(cache.schedule)!.slice(1)})` : ''}</span>
              ) : (
              <Vertical gap={rn ? 0 : spacing.A}>
                <span>{scheduleLabel(cache.schedule)}</span>
                {scheduleDetail(cache.schedule) && (
                  <div className={rn ? styles.secondLine : undefined}>
                    <Typography variant="footnote" color="gray-light" noMargin>{scheduleDetail(cache.schedule)}</Typography>
                  </div>
                )}
              </Vertical>
              )}
            </KeyValue>
            <KeyValue dark={rn} label="Cache size">
              {purged ? (
                <Horizontal gap={spacing.B} align="center">
                  <span>—</span>
                  {rn ? <StatusText kind="neutral" label="Purged" /> : <StatusPill kind="neutral" label="Purged" />}
                </Horizontal>
              ) : pendingFirstRun ? '—' : formatSizeMB(cache.cacheSizeMB)}
            </KeyValue>
            {(() => {
              // Status first (Vivek, 11 Nov): what happened leads; when it happened sits under it in grey,
              // like "Refresh frequency / Excluding weekends".
              const lastRun = cache.runs.find((r) => r.runType === 'Scheduled' || r.runType === 'Ad-hoc');
              return lastRun && oneLine ? (
                // One line (13 Nov): status (time), then View details last.
                <KeyValue dark label="Last run">
                  <Horizontal gap={spacing.B} align="center">
                    <StatusText kind={runStatusPillKind(lastRun.status)} label={`${lastRun.status} (${lastRun.startTime})`} />
                    {lastRun.status === 'Error' && (
                      <Link href="#" onClick={(e) => { e.preventDefault(); setShowHistory(true); }}>View details</Link>
                    )}
                  </Horizontal>
                </KeyValue>
              ) : lastRun ? (
                <KeyValue dark label="Last run">
                  <Vertical gap={0}>
                    <Horizontal gap={spacing.B} align="center">
                      <StatusText kind={runStatusPillKind(lastRun.status)} label={lastRun.status} />
                      {lastRun.status === 'Error' && (
                        <Link href="#" onClick={(e) => { e.preventDefault(); setShowHistory(true); }}>
                          View details
                        </Link>
                      )}
                    </Horizontal>
                    <div className={styles.secondLine}>
                      <Typography variant="footnote" color="gray-light" noMargin>{lastRun.startTime}</Typography>
                    </div>
                  </Vertical>
                </KeyValue>
              ) : pendingFirstRun ? (
                // Pending first run (12 Nov): it's a run state, so it sits in Last run; Cache size shows —.
                <KeyValue dark label="Last run">Pending first run</KeyValue>
              ) : null;
            })()}
            <KeyValue dark={rn} label="Next scheduled run">{nextRunCell}</KeyValue>
              </>
            ) : (
              <>
            <KeyValue dark={rn} label="Cache scope">{cache.window === 'full' ? 'Full model' : 'Custom'}</KeyValue>
            <KeyValue dark={rn} label="Refresh frequency">
              <Vertical gap={rn ? 0 : spacing.A}>
                <span>{scheduleLabel(cache.schedule)}</span>
                {scheduleDetail(cache.schedule) && (
                  <div className={rn ? styles.secondLine : undefined}>
                    <Typography variant="footnote" color="gray-light" noMargin>{scheduleDetail(cache.schedule)}</Typography>
                  </div>
                )}
              </Vertical>
            </KeyValue>
            <KeyValue dark={rn} label="Cache size">
              {purged ? (
                <Horizontal gap={spacing.B} align="center">
                  <span>—</span>
                  {rn ? <StatusText kind="neutral" label="Purged" /> : <StatusPill kind="neutral" label="Purged" />}
                </Horizontal>
              ) : pendingFirstRun ? 'Pending first run' : formatSizeMB(cache.cacheSizeMB)}
            </KeyValue>
            {(() => {
              const lastRun = cache.runs.find((r) => r.runType === 'Scheduled' || r.runType === 'Ad-hoc');
              return lastRun ? (
                <KeyValue dark={rn} label="Last run">
                  <Horizontal gap={spacing.B} align="center">
                    <span>{lastRun.startTime}</span>
                    {rn ? <StatusText kind={runStatusPillKind(lastRun.status)} label={lastRun.status} /> : <StatusPill kind={runStatusPillKind(lastRun.status)} label={lastRun.status} />}
                    {/* One animated in-progress icon (Vivek, 11 Nov): the spinner is the status, so the
                        separate refresh-status button only shows in Original. */}
                    {!rn && lastRun.status === 'In progress' && (
                      <Button
                        variant="tertiary"
                        size="small"
                        icon="refresh"
                        iconOnly
                        aria-label="Refresh run status"
                        onClick={refreshRunStatus}
                      >
                        Refresh run status
                      </Button>
                    )}
                    {lastRun.status === 'Error' && (
                      <Link href="#" onClick={(e) => { e.preventDefault(); setShowHistory(true); }}>
                        View details
                      </Link>
                    )}
                  </Horizontal>
                </KeyValue>
              ) : null;
            })()}
            <KeyValue dark={rn} label="Next scheduled run">{nextRunCell}</KeyValue>
              </>
            )}
          </div>

          {cache.window === 'custom' && cache.tableSettings && (
            <Vertical gap={spacing.B} className={styles.perTableBlock}>
              <Typography variant="content-label" color="base" noMargin>
                Per-table settings
              </Typography>
              <Table columns={settingsSummary as unknown as TableColumn[]} data={cache.tableSettings as unknown as Record<string, unknown>[]} rowKey="tableId" bordered={!rn} compact /* Vivek, 11 Nov: 72px rows too tall for single values; compact ≈ product data table rows */ />
            </Vertical>
          )}
        </Vertical>

        {/* Analytics — cache hit / miss. Always shown for a live cache; empty
            (zeroed) until queries have run against it. */}
        {/* Analytics hidden in Radiant new for now (Vivek, 11 Nov); Original still shows it. */}
        {!rn && !purged && !pendingFirstRun && (
          <Vertical gap={spacing.C}>
            <SectionHeader title="Analytics" size="small" />
            <Typography variant="footnote" color="gray-light" noMargin>
              {cache.analytics
                ? `Based on the last cache run · ${cache.analytics.basedOn}`
                : 'No queries have run against this cache yet — stats appear once they do.'}
            </Typography>
            {rn ? (
              // CF5 (11 Nov): the DataCache page tile (Usage KPI card); copy unchanged.
              <div className={styles.kpiGrid}>
                <KpiCard label="Total queries fired" value={cache.analytics ? formatRowsFull(cache.analytics.totalQueries) : '0'} />
                <KpiCard
                  label="Queries on cached data"
                  value={cache.analytics ? `${pct(cache.analytics.cachedQueries, cache.analytics.totalQueries)}%` : '—'}
                  sub={`${cache.analytics ? formatRowsFull(cache.analytics.cachedQueries) : 0} queries`}
                />
                <KpiCard
                  label="Queries on live data"
                  value={cache.analytics ? `${pct(cache.analytics.liveQueries, cache.analytics.totalQueries)}%` : '—'}
                  sub={`${cache.analytics ? formatRowsFull(cache.analytics.liveQueries) : 0} queries`}
                />
              </div>
            ) : (
              <Horizontal gap={spacing.D} align="stretch" wrap>
              <StatCard label="Total queries fired" value={cache.analytics ? formatRowsFull(cache.analytics.totalQueries) : '0'} />
              <StatCard
                label="Queries on cached data"
                value={cache.analytics ? `${pct(cache.analytics.cachedQueries, cache.analytics.totalQueries)}%` : '—'}
                sub={`${cache.analytics ? formatRowsFull(cache.analytics.cachedQueries) : 0} queries`}
              />
              <StatCard
                label="Queries on live data"
                value={cache.analytics ? `${pct(cache.analytics.liveQueries, cache.analytics.totalQueries)}%` : '—'}
                sub={`${cache.analytics ? formatRowsFull(cache.analytics.liveQueries) : 0} queries`}
              />
            </Horizontal>
            )}
          </Vertical>
        )}

      </Vertical>

      {modalOpen && (
        <SettingsModal
          model={model}
          isEdit={modalIsEdit}
          initial={modalIsEdit ? editDraft : undefined}
          onClose={() => setModalOpen(false)}
          onSave={(d) => handleSaveConfig(d, modalIsEdit)}
        />
      )}

      {showHistory && <RunHistoryModal model={model} onClose={() => setShowHistory(false)} radiant={rn} />}

      {confirm === 'purge' && (
        <ConfirmModal
          radiant={rn}
          title="Purge current cache?"
          message="This will delete the current copy of your cached data from ThoughtSpot. Your cache settings will remain and the cache will run as per schedule."
          confirmText="Purge current cache"
          onConfirm={purgeCache}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm === 'disable' && (
        <ConfirmModal
          radiant={rn}
          title="Disable caching?"
          message="This deletes the cache data and its configuration. All queries will run live, directly from source."
          confirmText="Disable caching"
          onConfirm={disableCache}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toast && <FloatingToast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
    </>
  );
};

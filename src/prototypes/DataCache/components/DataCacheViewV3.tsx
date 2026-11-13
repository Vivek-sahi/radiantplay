import React, { useState } from 'react';
import { Alert, Button, Card, Grid, Icon, Modal, ModalFooter, Pagination, SearchInput, SegmentedControl, Table, TableCellRenderers, Typography, Horizontal, Vertical } from '@/components';
import type { IconName, TableColumn } from '@/components';
import { StatusPill, StatusText, SectionHeader, FloatingToast, type PillKind } from './primitives';
import { AddHoursModal } from './AddHoursModal';
import { LimitBanner, type Limit } from './LimitBanner';
import { EstimateModal } from './EstimateModal';
import { ReceiptLines } from './HookBoxes';
import { c, spacing } from '../styles';
import styles from './DataCacheViewV3.module.css';
import {
  allowancePct,
  computeEstimate,
  fitsFreeHours,
  planCoverage,
  formatRowsFull,
  gbUsed,
  hoursUsed,
  isCacheable,
  usd,
  usdRangeYr,
  warehouseHours,
  RATE_PER_QUERY,
  RATE_PER_HOUR,
  HIT_CEILING,
  queryTimeAvoidedHours,
  formatSizeMB,
} from '../utils';
import type { DataModel, EstimateInputs, Org, Plan } from '../types';

export type ModelsView = 'segmented' | 'both' | 'cachedOnly' | 'single';

/** The proposed designs (4 Nov): banner 1 with the calculator folded in, four ways. */
export type BannerStyle = 'inline' | 'modal' | 'receipt' | 'expand';
/** The tag beside the page title: nothing (the convention), a short neutral label, or the green pill. */
export type TitleTag = 'none' | 'neutral' | 'pill';

/** Ways to make the plan line under the title stand out (Vivek, 4 Nov). */
/** The page's banner, picked in the gear (11 Nov): the four Radiant-surface banners Vivek kept. */
export type PromoVariant = 'I' | 'F' | 'J2' | 'K';

export type PlanLine = 'plain' | 'bold' | 'pills' | 'strip';
export const PLAN_LINE_OPTIONS: { id: PlanLine; label: string }[] = [
  { id: 'plain', label: 'Plain' },
  { id: 'bold', label: 'Bold' },
  { id: 'pills', label: 'Pills' },
  { id: 'strip', label: 'Strip' },
];

export const TITLE_TAG_OPTIONS: { id: TitleTag; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'neutral', label: 'Included' },
  { id: 'pill', label: 'Green pill' },
];
export const BANNER_OPTIONS: { id: BannerStyle; label: string }[] = [
  { id: 'inline', label: 'Banner · the calculator inline' },
  { id: 'modal', label: 'Banner · calculator in a modal' },
  { id: 'receipt', label: 'Banner · receipt in a modal' },
  { id: 'expand', label: 'Banner · expands into the calculator' },
];

const NOT_ENABLED = 'Contact your ThoughtSpot rep to enable caching.';
const TOP = 10;
const ORG_SCOPE = 'Last 30 days, on your cacheable models';

/** Starting inputs for the org-level estimate: the queries on the cacheable models, at the ceiling and rate. */
export const defaultOrgEstimate = (org: Org): EstimateInputs => ({
  queriesPerMonth: Math.round((org.warehouseQueries30d * org.volumeShare) / 100),
  avgQuerySeconds: org.warehouseQueries30d > 0 ? Math.round(((org.warehouseHours30d * 3600) / org.warehouseQueries30d) * 10) / 10 : 3,
  hitPct: Math.round(HIT_CEILING * 100),
  ratePerQuery: RATE_PER_QUERY,
  hoursPerMonth: org.cacheableHours30d,
  ratePerHour: RATE_PER_HOUR,
});

const cacheStatus = (m: DataModel): { kind: PillKind; label: string } => {
  const cache = m.cache!;
  if (cache.status === 'paused') return { kind: 'warning', label: 'Model changed' };
  if (cache.status === 'purged') return { kind: 'neutral', label: 'Purged' };
  if (cache.runs.some((r) => r.status === 'In progress')) return { kind: 'neutral', label: 'In progress' };
  if (cache.lastRunStatus === 'Error') return { kind: 'failure', label: 'Error' };
  return { kind: 'success', label: 'Success' }; // one word with the Caching tab and run history (Vivek, 12 Nov)
};
const queries = (m: DataModel) => m.usage?.warehouseQueries30d ?? 0;

// T-series (11 Nov): the Usage page's KPI card. Title (16/24, no icon), the description right
// under it (14/20 grey; the line is kept even when empty so values line up across the row),
// then the value, then the visual (our meter). `icon` stays in the props but isn't drawn.
const Tile: React.FC<{ icon: IconName; label: string; value: string; of?: string; meter?: number; warn?: boolean; sub: string }> = ({ label, value, of, sub }) => (
  <Card className={styles.tile}>
    <Vertical gap={0} className={styles.tileBody}>
      <Typography variant="content-label" color="base" noMargin>{label}</Typography>
      <Typography variant="body-normal" color="gray-light" noMargin ellipsis={{ rows: 1 }} className={styles.tileDesc}>{sub}</Typography>
      <Horizontal gap={spacing.B} align="baseline" className={styles.tileValue}>
        <Typography variant="page-title" color="base" as="span" noMargin>{value}</Typography>
        {of && <Typography variant="body-normal" color="gray-light" as="span" noMargin>{of}</Typography>}
      </Horizontal>
      {/* T4 (11 Nov): library options — at 0 the track shows empty (hideOnZero only drops the 4px
          minimum fill, the dot); yellow when the limit is reached. */}
      {/* Progress bars removed (Vivek, 11 Nov) — tiles are title, description, value only. */}
    </Vertical>
  </Card>
);

/**
 * The Data Cache page, proposed designs (4 Nov). Title with the Included pill, the plan
 * line, the banner (banner 1: the saving as a hero figure on a tinted panel, the copy
 * beside it, the calculator folded in one of four ways), the four metrics, then the
 * PM's table unchanged. The metrics are always there; nothing cached reads "0 of 1,000".
 */
export const DataCacheViewV3: React.FC<{
  org: Org;
  models: DataModel[];
  plan: Plan;
  enabled: boolean;
  banner: BannerStyle;
  titleTag: TitleTag;
  planLine: PlanLine;
  /** A plan limit reached: query hours used up, or storage full. */
  limit: Limit;
  promo: PromoVariant;
  /** Below the threshold the saving column is hidden; on, it shows for every org (open question). */
  savingForAll: boolean;
  estimate: EstimateInputs;
  onEstimate: (next: EstimateInputs) => void;
  onOpenModel: (modelId: string) => void;
  onCacheModel: (modelId: string) => void;
  /** 11 Nov (Vivek): the product's original page — metric tiles + a "Cached models" table only, no banner. */
  original?: boolean;
  /** 11 Nov (Vivek): Radiant new models table — 'segmented' (Not cached / Cached control next to the
   *  title, landing on Not cached), 'both' (two tables), 'cachedOnly' (the cached table only, as the
   *  original page but in the new UI), 'single' (one mixed list). */
  modelsView?: ModelsView;
  /** Banner title size (12 Nov): 'large' = Headline Large 32/40; 'page' = one size below, Page title 24/32. */
  promoTitle?: 'large' | 'page';
}> = ({ org, models, plan, enabled, titleTag, planLine, limit, promo, savingForAll, estimate, onEstimate, onOpenModel, onCacheModel, original = false, modelsView = 'segmented', promoTitle = 'large' }) => {
  // Land on Cached once more than 5 models are cached, else on Not cached (Vivek, 13 Nov).
  const [tableView, setTableView] = useState<'notCached' | 'cached'>(() => (models.filter((m) => m.cache).length > 5 ? 'cached' : 'notCached'));
  const [query, setQuery] = useState('');
  const [notCachedPage, setNotCachedPage] = useState(1);
  const [addFor, setAddFor] = useState<DataModel | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [open, setOpen] = useState<null | 'calc' | 'receipt'>(null);

  // ── the numbers ──
  const cached = models.filter((m) => m.cache && m.cache.status !== 'purged');
  const used = hoursUsed(models);
  const hoursLeft = Math.max(0, plan.freeHours - used);
  const gb = gbUsed(models);
  const fromCache = cached.reduce((t, m) => t + (m.cache!.analytics?.cachedQueries ?? 0), 0);
  // The rate the user sets in Estimate your savings drives the tile and the table (Vivek, 12 Nov); default $3.
  const ratePerHour = estimate.ratePerHour;
  const saved = queryTimeAvoidedHours(cached) * ratePerHour; // compute hours served from cache × $ per hour
  const est = computeEstimate(estimate, plan);

  // ── the one list: the PM's table ──
  const byQueries = (a: DataModel, b: DataModel) => queries(b) - queries(a);
  const ordered = [...models.filter(isCacheable).sort(byQueries), ...models.filter((m) => !isCacheable(m)).sort(byQueries)];
  const list = ordered.slice(0, TOP); // top 10, no Show all (Vivek, 4 Nov)
  const fits = (m: DataModel) => fitsFreeHours(m, used, plan);
  // TB2 (11 Nov): status as the Object Table's Text cell with a status icon (no pills).
  const statusCell = (kind: PillKind, label: string) => {
    const icon: IconName = kind === 'success' ? 'checkmark-circle' : kind === 'failure' ? 'cross-circle' : kind === 'warning' ? 'exclamation-point-circle' : 'clock';
    const color = kind === 'success' ? c['content-success'] : kind === 'failure' ? c['content-failure'] : kind === 'warning' ? c['content-warning'] : c['content-secondary'];
    return (
      <Horizontal gap={spacing.B} align="center">
        <Icon name={icon} size="m" color={color} />
        <Typography variant="body-normal" color="base" as="span" noMargin>{label}</Typography>
      </Horizontal>
    );
  };
  // TB3/TB5 (11 Nov): the Object Table's Button cell — a tertiary text button; disabled is grey text.
  const textButton = (label: string, onClick?: () => void, disabled = false) => (
    <Button variant="tertiary" disabled={disabled} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>{label}</Button> /* default size: 14px, Body Normal, as the Figma Button cell */
  );
  const action = (row: DataModel) => {
    if (row.cache) {
      const s = cacheStatus(row);
      return limit === 'hours' ? statusCell('warning', 'Paused') : statusCell(s.kind, s.label);
    }
    // Not cacheable: a disabled Cache Model button in place of the reason text (Vivek, 4 Nov).
    if (!isCacheable(row)) return textButton('Cache Model', undefined, true);
    // Storage full: nothing new can be cached. Hours used up: every row asks for hours (the PM's frame).
    if (limit === 'storage') return textButton('Cache Model', undefined, true);
    return fits(row) && limit !== 'hours'
      ? textButton('Cache Model', () => onCacheModel(row.id), !enabled)
      : textButton('Add hours', () => setAddFor(row), !enabled);
  };
  const columns: TableColumn<DataModel>[] = [
    // TB1 (11 Nov): the Object Table's Title cell (brand title, no icon); the whole row opens the model.
    { key: 'name', label: 'Model', render: TableCellRenderers.title() /* no icon (Vivek, 11 Nov) */ as unknown as TableColumn<DataModel>['render'] },
    // Compute hours drive the saving (5 Nov); queries stay as the secondary column.
    { key: 'hours', label: 'Compute hours, 30 d', render: (_v, row) => (isCacheable(row) ? `${formatRowsFull(warehouseHours(row))} h` : '—') /* not cacheable: — (Vivek, 12 Nov) */ },
    { key: 'queries', label: 'Warehouse queries, 30 d', render: (_v, row) => (isCacheable(row) ? formatRowsFull(queries(row)) : '—') },
    ...(org.aboveThreshold || savingForAll
      ? [{
          key: 'saving',
          label: 'Estimated cost savings',
          render: (_v: unknown, row: DataModel) => {
            if (!isCacheable(row)) return '—';
            // Same estimate before, during and after caching (Vivek, 4 Nov).
            // Same formula as the Estimate modal (Vivek, 12 Nov): hours × $ per hour × 12 × share served from cache.
            return usdRangeYr(warehouseHours(row) * ratePerHour * 12 * (estimate.hitPct / 100));
          },
        }]
      : []),
    { key: 'action', label: '', width: '180px', render: (_v, row) => action(row) },
  ];

  // ── Not cached / Cached views (11 Nov) ──
  const lastRunOf = (m: DataModel) => m.cache?.runs.find((r) => r.runType === 'Scheduled' || r.runType === 'Ad-hoc');
  const notCachedList = ordered.filter((m) => !m.cache).slice(0, TOP);
  const notCachedCount = models.filter((m) => !m.cache).length;
  const cachedList = [...models.filter((m) => m.cache)].sort(byQueries);
  // Not cached: the growth list — usage, the saving, Cache Model.
  const notCachedColumns = columns;
  // Cached: the operating list — the dev build's columns (Model, Rows, Size, Status, Refreshed), in
  // Object Table cells: status as icon + text.
  const cachedColumns: TableColumn<DataModel>[] = [
    { key: 'name', label: 'Model', render: TableCellRenderers.title() as unknown as TableColumn<DataModel>['render'] },
    { key: 'status', label: 'Status', render: (_v, row) => {
      const s = cacheStatus(row);
      return limit === 'hours' ? <StatusText kind="warning" label="Paused" /> : <StatusText kind={s.kind} label={s.label} />;
    } },
    { key: 'refreshed', label: 'Refreshed', render: (_v, row) => lastRunOf(row)?.startTime ?? '—' },
    { key: 'size', label: 'Size', render: (_v, row) => (row.cache?.status === 'purged' ? '—' : formatSizeMB(row.cache!.cacheSizeMB)) },
    { key: 'rows', label: 'Rows', render: (_v, row) => (row.cache?.status === 'purged' ? '—' : formatRowsFull(row.cache!.rowCount)) },
  ];
  // Original (the product before the marketing pass): cached models only, pills, bordered table.
  const originalColumns: TableColumn<DataModel>[] = [
    { key: 'name', label: 'Model', render: TableCellRenderers.title() as unknown as TableColumn<DataModel>['render'] },
    { key: 'rows', label: 'Rows', render: (_v, row) => formatRowsFull(row.cache!.rowCount) },
    { key: 'size', label: 'Size', render: (_v, row) => formatSizeMB(row.cache!.cacheSizeMB) },
    { key: 'status', label: 'Status', render: (_v, row) => { const s = cacheStatus(row); return <StatusPill kind={s.kind} label={s.label} />; } },
    { key: 'refreshed', label: 'Refreshed', render: (_v, row) => lastRunOf(row)?.startTime ?? '—' },
  ];
  const openRow = (row: Record<string, unknown>) => onOpenModel(String(row.id));
  // Search (11 Nov): filters the view on show by model name.
  // Pagination replaces "Show all" (Vivek, 12 Nov): the library Table's pager, Range form
  // ("Showing 1-10 of N results"). N = the org's not-cached models (active − cached), not the
  // org total. The prototype holds 10 rows per org, so pages move the range but rows stay.
  const notCachedTotal = Math.max(org.activeModels - cachedList.length, notCachedCount);
  const notCachedPages = Math.max(1, Math.ceil(notCachedTotal / TOP));
  const notCachedPager = (
    <Pagination.Range
      currentPage={notCachedPage}
      totalPages={notCachedPages}
      itemsPerPage={TOP}
      totalItems={notCachedTotal}
      onPageChange={setNotCachedPage}
    />
  );
  const matches = (m: DataModel) => !query.trim() || m.name.toLowerCase().includes(query.trim().toLowerCase());

  // ── the banner ──
  // Coverage copy: Vivek's line (4 Nov), the % from the PM's coverage maths.
  const cov = planCoverage(org, plan);
  const em = (text: string) => <Typography variant="content-label-subhead" color="base" as="span" noMargin>{text}</Typography>;
  // BN-promo iterations (11 Nov, trial; Vivek: "title on the left, description below it, the
  // savings value on the right, with icons or an illustration about savings"). All three use the
  // Radiant promo hero surface (On Base, radius 8, surface shadow, no gradient). Icons only from
  // the Radiant set; the illustration is the library's. Copy is the existing copy, nothing new.
  // Vivek's title and description (11 Nov), shared by every iteration.
  const hitPct = estimate.hitPct;
  const rate = Number.isInteger(estimate.ratePerHour) ? estimate.ratePerHour : estimate.ratePerHour.toFixed(2);
  const promoLeft = (
    <Vertical gap={0} className={`${styles.promoText} ${styles.promoTextD}`}>
      <Typography variant={promoTitle === 'page' ? 'page-title' : 'headline-large'} color="base" as="h2" noMargin>
        {/* At 24px the break moves after "compute" (Vivek, 12 Nov). */}
        {promoTitle === 'page'
          ? <>Save up to {Math.round(HIT_CEILING * 100)}% of warehouse compute<br />costs with DataCache</>
          : <>Save up to {Math.round(HIT_CEILING * 100)}% of warehouse<br />compute costs with DataCache</>}
      </Typography>
      <div className={styles.promoDescD}><Typography variant="body-normal" color="gray-light" noMargin>
        Your plan includes {formatRowsFull(plan.freeHours)} compute hours, enough to cache {em(`${cov.pct}%`)} of your models.
      </Typography></div>
      <div className={styles.promoAction}><Button variant="secondary" onClick={() => setOpen('calc')}>Estimate your savings</Button></div>
    </Vertical>
  );
  // Right column (11 Nov round 2): the figure + Vivek's caption, centred; four backgrounds built
  // from system colour tokens (Radiant has no background patterns). B (icons) and C (checkmark) gone.
  const promoFigure = (
    <Vertical gap={spacing.A} align="center" className={styles.promoFigure}>
      <Typography variant="headline-large" color="base" as="span" noMargin>{usdRangeYr(est.savingPerYear)}</Typography>
      <Typography variant="footnote" color="gray-light" noMargin className={styles.promoCaption}>
        Estimated saving cost at ${rate} per warehouse compute hour with {hitPct}% of queries served from DataCache
      </Typography>
    </Vertical>
  );
  // Emphasis (11 Nov): the number in brand blue; no box (Vivek) — the icon wall clears around it.
  const promoFigureStrong = (
    <Vertical gap={spacing.A} align="center" className={styles.promoFigure}>
      <Typography variant="headline-large" color="accent" as="span" noMargin>{usdRangeYr(est.savingPerYear)}</Typography>
      <Typography variant="footnote" color="gray-light" noMargin className={styles.promoCaption}>
        Estimated saving cost at ${rate} per warehouse compute hour with {hitPct}% of queries served from DataCache
      </Typography>
    </Vertical>
  );
  // F: the Develop-hero idea — rows of rounded strokes in soft token colours, fading at the edges.
  const LINE_ROWS: number[][] = [
    [18, 9, 26, 12, 22], [10, 30, 8, 16, 14], [24, 12, 20, 9, 18], [8, 16, 28, 14, 10],
    [20, 10, 14, 26, 12], [14, 24, 9, 18, 20], [26, 8, 16, 12, 22],
  ];
  const TONES = [styles.toneBrand, styles.toneSuccess, styles.toneInfo, styles.toneWarning];
  const linesArt = (
    <div className={styles.linesArt} aria-hidden>
      {LINE_ROWS.map((row, r) => (
        <div key={r} className={styles.linesRow} style={{ marginLeft: `${(r % 3) * 6}%` }}>
          {row.map((w, k) => <span key={k} className={`${styles.line} ${TONES[(r + k) % TONES.length]}`} style={{ width: `${w}%` }} />)}
        </div>
      ))}
    </div>
  );
  // Icon wall: the right column filled with Radiant icons (data, speed, schedule, savings), grey,
  // clearing around the figure through a radial mask.
  // Curated (11 Nov, Vivek: icons that mean queries, warehouse, costs, speed). Radiant has no money icon.
  const WALL_ICONS: IconName[] = ['database', 'magnifying-glass', 'rocket', 'arrow-down-circle', 'schema', 'answer', 'clock', 'tag', 'table', 'formula', 'sync', 'model', 'data-column'];
  const iconWall = (
    <div className={styles.iconWall} aria-hidden>
      {Array.from({ length: 84 }, (_, k) => (
        <span key={k} className={styles.wallCell}><Icon name={WALL_ICONS[(k * 7) % WALL_ICONS.length]} size="m" color={c['content-tertiary']} /></span>
      ))}
    </div>
  );
  // The four banners Vivek kept (11 Nov), one shown at a time, picked in the gear.
  const promoIterations: { id: PromoVariant; rightClass: string; right: React.ReactNode }[] = [
    { id: 'I', rightClass: styles.rightDots, right: promoFigureStrong }, // blue value (Vivek, 11 Nov)
    { id: 'F', rightClass: styles.rightLines, right: <>{linesArt}{promoFigure}</> },
    { id: 'J2', rightClass: styles.rightIcons, right: <>{iconWall}{promoFigureStrong}</> },
    { id: 'K', rightClass: styles.rightGrid, right: promoFigureStrong }, // blue value (Vivek, 11 Nov)
  ];
  const chosen = promoIterations.find((it) => it.id === promo) ?? promoIterations[0];
  const promoEl = (
    <div className={styles.promo}>
      <div className={styles.promoGrid}>
        <div className={styles.promoCol}>{promoLeft}</div>
        <div className={`${styles.promoCol} ${styles.promoRightCol} ${chosen.rightClass}`}>{chosen.right}</div>
      </div>
    </div>
  );
  // The gradient banner (bannerEl) is retired here; it lives on in DataCacheViewLive4Nov.

  return (
    <Vertical gap={spacing.F} className={styles.page}>
      <Vertical gap={spacing.B}>
        <Horizontal gap={spacing.C} align="center">
          <Typography variant="page-title" color="base" as="h1" noMargin>DataCache</Typography>
          {enabled && titleTag === 'pill' && <StatusPill kind="success" icon="checkmark" label="Included in your plan" />}
          {enabled && titleTag === 'neutral' && <StatusPill kind="neutral" label="Included" />}
        </Horizontal>
        {planLine === 'plain' && (
          <Typography variant="body-normal" color="gray-light" noMargin>
            Your plan includes {formatRowsFull(plan.freeHours)} compute hours and {plan.freeGB} GB of cache storage a month.
          </Typography>
        )}
        {planLine === 'bold' && (
          <Typography variant="body-normal" color="gray-light" noMargin>
            Your plan includes {em(`${formatRowsFull(plan.freeHours)} compute hours`)} and {em(`${plan.freeGB} GB of cache storage`)} a month.
          </Typography>
        )}
        {planLine === 'pills' && (
          <Horizontal gap={spacing.B} align="center" wrap>
            <Typography variant="body-normal" color="gray-light" noMargin>Your plan includes</Typography>
            <StatusPill kind="success" icon="clock" label={`${formatRowsFull(plan.freeHours)} compute hours a month`} />
            <StatusPill kind="success" icon="database" label={`${plan.freeGB} GB of cache storage`} />
          </Horizontal>
        )}
        {planLine === 'strip' && (
          <Horizontal gap={spacing.F} align="center" wrap className={styles.planStrip}>
            <Typography variant="content-label" color="success" noMargin>Included in your plan</Typography>
            <Horizontal gap={spacing.B} align="center">
              <Icon name="clock" size="m" color={c['content-secondary']} />
              {em(`${formatRowsFull(plan.freeHours)} compute hours`)}
              <Typography variant="body-normal" color="gray-light" as="span" noMargin>a month</Typography>
            </Horizontal>
            <Horizontal gap={spacing.B} align="center">
              <Icon name="database" size="m" color={c['content-secondary']} />
              {em(`${plan.freeGB} GB`)}
              <Typography variant="body-normal" color="gray-light" as="span" noMargin>of cache storage</Typography>
            </Horizontal>
          </Horizontal>
        )}
      </Vertical>
      {!enabled && <Alert status="info" variant="section" dismissible={false} message={NOT_ENABLED} className={styles.fullWidth} />}
      <LimitBanner limit={limit} plan={plan} />

      {!original && modelsView !== 'cachedOnly' && promoEl /* no banner in Original or in Cached models only (Vivek, 11 Nov) */}

      {/* BP1 (11 Nov): Radiant Grid with the breakpoint tokens: 4 across from xl, 2 × 2 from sm, 1 below. */}
      <Grid className={styles.tileGrid}>
        <Tile icon="clock" label="Compute hours" value={formatRowsFull(limit === 'hours' ? plan.freeHours : used)} of={`of ${formatRowsFull(plan.freeHours)} hrs`} meter={limit === 'hours' ? 100 : allowancePct(used, plan.freeHours)} warn={limit === 'hours'} sub="" /* Vivek 11 Nov: only the cost tile has a description */ />
        <Tile icon="database" label="Storage" value={limit === 'storage' ? `${plan.freeGB} GB` : gb >= 1 ? `${gb.toFixed(gb < 10 ? 1 : 0)} GB` : gb > 0 ? `${Math.round(gb * 1024)} MB` : '0 GB'} of={`of ${plan.freeGB} GB`} meter={limit === 'storage' ? 100 : allowancePct(gb, plan.freeGB)} warn={limit === 'storage'} sub="" />
        <Tile icon="chart" label="Queries served from cache" value={formatRowsFull(fromCache)} sub="" />
        <Tile icon="chart" label="Warehouse cost avoided" value={fromCache ? `~${usd(saved)}` : '$0'} sub={fromCache ? `About ${usd(saved * 12)} a year at this rate` : `At $${Number.isInteger(ratePerHour) ? ratePerHour : ratePerHour.toFixed(2)} per warehouse compute hour`} />
      </Grid>

      {original ? (
        <Vertical gap={spacing.D}>
          <SectionHeader title="Cached models" />
          <Table columns={originalColumns as unknown as TableColumn[]} data={cachedList as unknown as Record<string, unknown>[]} rowKey="id" bordered hoverable onRowClick={openRow} />
        </Vertical>
      ) : modelsView === 'cachedOnly' ? (
        <Vertical gap={spacing.D}>
          <SectionHeader title="Cached models" />
          <Table columns={cachedColumns as unknown as TableColumn[]} data={cachedList as unknown as Record<string, unknown>[]} rowKey="id" hoverable onRowClick={openRow} />
        </Vertical>
      ) : modelsView === 'both' ? (
        <Vertical gap={spacing.H}>
          {/* Not cached first (Vivek, 12 Nov). */}
          <Vertical gap={spacing.D}>
            <SectionHeader title="Not cached models" />
            <Table columns={notCachedColumns as unknown as TableColumn[]} data={notCachedList as unknown as Record<string, unknown>[]} rowKey="id" hoverable onRowClick={openRow} />
            {notCachedPager}
          </Vertical>
          <Vertical gap={spacing.D}>
            <SectionHeader title="Cached models" />
            <Table columns={cachedColumns as unknown as TableColumn[]} data={cachedList as unknown as Record<string, unknown>[]} rowKey="id" hoverable onRowClick={openRow} />
          </Vertical>
        </Vertical>
      ) : modelsView === 'segmented' ? (
        <Vertical gap={spacing.D}>
          {/* Title on its own line; below it the Liveboards list toolbar (Object Table Revamp 455:25943):
              Search (200px) then the Not cached / Cached control (Vivek, 11 Nov). */}
          <Typography variant="section-label" color="base" as="h2" noMargin>Models</Typography>
          <Horizontal gap={spacing.C} align="center" wrap>
            <div className={styles.modelsSearch}>
              <SearchInput placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} onClear={() => setQuery('')} />
            </div>
            <SegmentedControl
              options={[
                { id: 'cached', label: `Cached (${formatRowsFull(cachedList.length)})` },
                { id: 'notCached', label: `Not cached (${formatRowsFull(notCachedTotal)})` },
              ]}
              value={tableView}
              onChange={(v) => setTableView(v as 'notCached' | 'cached')}
              aria-label="Models to show"
              className={styles.modelsToggle}
            />
          </Horizontal>
          {tableView === 'cached' ? (
            // Always clickable; empty = the Table's empty state (Vivek, 12 Nov).
            <Table columns={cachedColumns as unknown as TableColumn[]} data={cachedList.filter(matches) as unknown as Record<string, unknown>[]} rowKey="id" hoverable onRowClick={openRow} emptyMessage="No models cached" />
          ) : (
            <>
              <Table columns={notCachedColumns as unknown as TableColumn[]} data={notCachedList.filter(matches) as unknown as Record<string, unknown>[]} rowKey="id" hoverable onRowClick={openRow} />
              {notCachedPager}
            </>
          )}
        </Vertical>
      ) : (
        <Vertical gap={spacing.D}>
        <SectionHeader title="Models" />
        <Table columns={columns as unknown as TableColumn[]} data={list as unknown as Record<string, unknown>[]} rowKey="id" hoverable onRowClick={(row) => onOpenModel(String((row as Record<string, unknown>).id))} />
        {/* Shown, not wired: the interaction isn't part of this prototype (Vivek, 4 Nov). */}
        <div>
          <Button variant="tertiary" size="small">Show all {formatRowsFull(org.activeModels)} models</Button>
        </div>
      </Vertical>
      )}

      {open === 'calc' && (
        <EstimateModal
          initial={estimate}
          plan={plan}
          queriesLabel="Warehouse compute hours on cacheable models"
          queriesHelp="Last 30 days"
          radiant
          onSave={(next) => { onEstimate(next); setOpen(null); }}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'receipt' && (
        <Modal isOpen onClose={() => setOpen(null)} title="How we estimate the saving" size="medium" footer={<ModalFooter primaryAction={<Button variant="primary" onClick={() => setOpen(null)}>Close</Button>} />}>
          <ReceiptLines inputs={estimate} plan={plan} scope={ORG_SCOPE} />
        </Modal>
      )}
      {addFor && (
        <AddHoursModal model={addFor} plan={plan} hoursLeft={hoursLeft} onRequest={() => { setAddFor(null); setToast('Request sent to your ThoughtSpot rep'); }} onClose={() => setAddFor(null)} />
      )}
      {toast && <FloatingToast message={toast} type="success" onDismiss={() => setToast(null)} />}
    </Vertical>
  );
};

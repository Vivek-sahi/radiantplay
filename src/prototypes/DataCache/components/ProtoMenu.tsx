import React, { useEffect, useRef, useState } from 'react';
import type { ReadingOrder } from './CachingTab';

// Caching tab states (Vivek, 12 Nov): one model (Dunder Mifflin Sales) shown in every state.
export const CACHE_STATE_MODEL = 'dunder-mifflin-sales';
export const CACHE_STATES = [
  { id: 'notCached', label: 'Not cached' },
  { id: 'pending', label: 'Pending first run' },
  { id: 'inProgress', label: 'In progress' },
  { id: 'cached', label: 'Cached' },
  { id: 'error', label: 'Error' },
  { id: 'modelChanged', label: 'Model changed' },
  { id: 'purged', label: 'Purged' },
  { id: 'notCacheable', label: 'Not cacheable' },
] as const;
export type CacheStateId = (typeof CACHE_STATES)[number]['id'];
import type { ModelsView } from './DataCacheViewV3';
import { Button, Card, Divider, SegmentedControl, Select, Toggle, Typography, Horizontal, Vertical } from '@/components';
import { JUMPS, SCENARIOS, type ScenarioId } from '../scenarios';
import { HOOK_BOX_OPTIONS, type HookBoxStyle } from './HookBoxes';
import { BANNER_OPTIONS, TITLE_TAG_OPTIONS, PLAN_LINE_OPTIONS, type BannerStyle, type TitleTag, type PlanLine } from './DataCacheViewV3';
import type { NavBadge } from './Shell';
import { HERO_OPTIONS, LAYOUT_OPTIONS, BACKGROUND_OPTIONS, ANIMATION_OPTIONS, ICON_OPTIONS, type HeroStyle, type HookLayout, type HookBackground, type AnimationStyle, type IconStyle } from './CachingHook';
import { LIMIT_OPTIONS, type Limit } from './LimitBanner';
import styles from './ProtoMenu.module.css';

export type PageVersion = 'v1' | 'v2' | BannerStyle;
const EARLIER: { id: PageVersion; label: string }[] = [
  { id: 'v1', label: 'v1 · everything on one page' },
  { id: 'v2', label: 'v2 · state picks what leads' },
];
const PROPOSED: { id: PageVersion; label: string }[] = BANNER_OPTIONS;

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <Horizontal justify="space-between" align="center" gap={spacingGap} className={styles.row}>
    <Typography variant="footnote" color="gray-light" noMargin>{label}</Typography>
    <div className={styles.control}>{children}</div>
  </Horizontal>
);
const spacingGap = 12;

/**
 * The prototype's own controls: a gear bottom-left that opens a settings panel. The
 * panel stays open while you switch, so two settings can be compared without
 * reopening a menu. None of it is a product feature.
 */
export const ProtoMenu: React.FC<{
  version: PageVersion;
  onVersion: (v: PageVersion) => void;
  boxStyle: HookBoxStyle;
  onBoxStyle: (b: HookBoxStyle) => void;
  hero: HeroStyle;
  onHero: (h: HeroStyle) => void;
  layout: HookLayout;
  onLayout: (l: HookLayout) => void;
  background: HookBackground;
  onBackground: (b: HookBackground) => void;
  animation: AnimationStyle;
  onAnimation: (a: AnimationStyle) => void;
  icon: IconStyle;
  onIcon: (i: IconStyle) => void;
  navBadge: NavBadge;
  onNavBadge: (b: NavBadge) => void;
  titleTag: TitleTag;
  onTitleTag: (t: TitleTag) => void;
  planLine: PlanLine;
  onPlanLine: (p: PlanLine) => void;
  scenario: ScenarioId;
  onScenario: (id: ScenarioId) => void;
  enabled: boolean;
  onEnabled: (on: boolean) => void;
  limit: Limit;
  onLimit: (l: Limit) => void;
  design: 'original' | 'live' | 'I' | 'F' | 'J2' | 'K';
  onDesign: (d: 'original' | 'live' | 'I' | 'F' | 'J2' | 'K') => void;
  modelsView: ModelsView;
  onModelsView: (v: ModelsView) => void;
  settingsLook: 'new' | 'original';
  onSettingsLook: (l: 'new' | 'original') => void;
  filledLook: 'new' | 'original';
  onFilledLook: (l: 'new' | 'original') => void;
  readingOrder: ReadingOrder;
  onReadingOrder: (o: ReadingOrder) => void;
  cacheState: CacheStateId | '';
  oneLine: boolean;
  onOneLine: (v: boolean) => void;
  promoTitle: 'large' | 'page';
  onPromoTitle: (s: 'large' | 'page') => void;
  onCacheState: (s: CacheStateId) => void;
  sectionButtons: 'small' | 'basic';
  onSectionButtons: (v: 'small' | 'basic') => void;
  savingForAll: boolean;
  onSavingForAll: (on: boolean) => void;
  onJump: (id: 'heavy' | 'low') => void;
  onReset: () => void;
  /** Back to the handoff design when explorations are switched off. */
  onLockDesign: () => void;
}> = ({ version, onVersion, boxStyle, onBoxStyle, hero, onHero, layout, onLayout, background, onBackground, animation, onAnimation, icon, onIcon, titleTag, onTitleTag, planLine, onPlanLine, scenario, onScenario, enabled, onEnabled, limit, onLimit, design, onDesign, modelsView, onModelsView, onSettingsLook, filledLook, onFilledLook, onReadingOrder, cacheState, onCacheState, oneLine, onOneLine, promoTitle, onPromoTitle, onSectionButtons, savingForAll, onSavingForAll, onJump, onReset, onLockDesign }) => {
  const [open, setOpen] = useState(false);
  // Close on a click outside the panel or on Escape (Vivek, 11 Nov). The panel's own dropdowns
  // render inside it, so clicks in them count as inside.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    // Capture on window and stop it: Radiant Play's own Escape (on document) would otherwise
    // also leave the prototype for the gallery.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);
  // Handoff lock (4 Nov): the panel shows the states a dev walks through; the design
  // explorations stay in the code behind this one switch, off by default.
  const [explore, setExplore] = useState(false);
  const seg = (opts: { id: string; label: string }[]) => opts.map((o) => ({ id: o.id, label: o.label }));
  return (
    <div ref={rootRef} className={styles.protoControls}>
      {open && (
        <Card className={styles.panel}>
          <Vertical gap={8} className={styles.panelBody}>
            <Horizontal justify="space-between" align="center">
              <Typography variant="content-label" color="base" noMargin>Prototype settings</Typography>
              <Button variant="tertiary" size="small" icon="cross" iconOnly aria-label="Close" onClick={() => setOpen(false)}>Close</Button>
            </Horizontal>

            {/* Gear order (Vivek, 11 Nov): DataCache page → Caching tab → states & other settings. */}
            <Typography variant="overline" color="gray-light" noMargin>DataCache page</Typography>
            {design !== 'original' && design !== 'live' && (
              <Row label="Models table"><div className={styles.gearSelect}><Select fullWidth size="small" options={[{ id: 'segmented', label: 'Not cached · Cached (control)' }, { id: 'cachedOnly', label: 'Cached models only' }, { id: 'single', label: 'Single table' }]} value={modelsView} onChange={(v) => onModelsView(v as ModelsView)} aria-label="Models table" /></div></Row>
            )}
            <Row label="Banner"><div className={styles.gearSelect}><Select fullWidth size="small" options={[{ id: 'original', label: 'Original · no banner, cached models' }, { id: 'live', label: 'Live (4 Nov) · gradient banner' }, { id: 'I', label: 'I · dots' }, { id: 'J2', label: 'J2 · icon wall, blue number' }, { id: 'K', label: 'K · grid' }]} value={design} onChange={(v) => onDesign(v as 'original' | 'live' | 'I' | 'F' | 'J2' | 'K')} aria-label="DataCache page version" /></div></Row>
            <Row label="Banner title"><SegmentedControl size="small" options={[{ id: 'large', label: '32 · Headline' }, { id: 'page', label: '24 · Page title' }]} value={promoTitle} onChange={(v) => onPromoTitle(v as 'large' | 'page')} /></Row>
            <Row label="Limit reached"><SegmentedControl size="small" options={seg(LIMIT_OPTIONS)} value={limit} onChange={(v) => onLimit(v as Limit)} /></Row>
            <Divider />
            <Typography variant="overline" color="gray-light" noMargin>Caching tab</Typography>
            {/* One switch per page (Vivek, 11 Nov): the Caching tab is Radiant new or Original as a whole —
                not-cached state, Caching settings modal, cached state (original order, two-line Last run,
                Basic 32px section buttons with a borderless "…"). The trials (reading orders B–D, Basic buttons, nav badge "Ours")
                left the gear. */}
            <Row label="Version">
              <SegmentedControl
                size="small"
                options={[{ id: 'new', label: 'Radiant new' }, { id: 'original', label: 'Original' }]}
                value={filledLook === 'original' ? 'original' : 'new'}
                onChange={(v) => {
                  const look = v as 'new' | 'original';
                  onLayout(look === 'new' ? 'columns-settings' : 'columns-original');
                  onSettingsLook(look);
                  onFilledLook(look);
                  onReadingOrder('before');
                  onSectionButtons(look === 'new' ? 'basic' : 'small');
                }}
              />
            </Row>
            {filledLook !== 'original' && (
              <Row label="Settings values"><SegmentedControl size="small" options={[{ id: 'one', label: 'One line' }, { id: 'two', label: 'Two lines' }]} value={oneLine ? 'one' : 'two'} onChange={(v) => onOneLine(v === 'one')} /></Row>
            )}
            <Row label="State"><div className={styles.gearSelect}><Select fullWidth size="small" placeholder="Open a model in…" options={CACHE_STATES.map((s) => ({ id: s.id, label: s.label }))} value={cacheState} onChange={(v) => onCacheState(v as CacheStateId)} aria-label="Caching tab state" /></div></Row>
            <Divider />
            <Typography variant="overline" color="gray-light" noMargin>States &amp; settings</Typography>
            <Row label="Scenario"><div className={styles.gearSelect}><Select fullWidth size="small" options={SCENARIOS.filter((s) => explore || !s.exploration).map((s) => ({ id: s.id, label: s.label }))} value={scenario} onChange={(v) => onScenario(v as ScenarioId)} aria-label="Scenario" /></div></Row>
            <Row label="Caching enabled on cluster"><Toggle checked={enabled} onChange={onEnabled} aria-label="Caching enabled on cluster" /></Row>
            <Row label="Jump to">
              <Horizontal gap={8}>
                {JUMPS.map((j) => (
                  <Button key={j.id} variant="secondary" size="small" onClick={() => onJump(j.id)}>{j.id === 'heavy' ? 'Heavy model' : 'Low-usage model'}</Button>
                ))}
              </Horizontal>
            </Row>
            <div className={styles.reset}>
              <Button variant="tertiary" size="small" icon="reset" iconPosition="leading" onClick={onReset}>Reset scenario</Button>
            </div>
            <Divider />
            <Row label="Design explorations"><Toggle checked={explore} onChange={(on) => { setExplore(on); if (!on) onLockDesign(); }} aria-label="Design explorations" /></Row>
            {explore && (
              <>
                <Typography variant="overline" color="gray-light" noMargin>Caching tab</Typography>
                <Row label="Layout"><SegmentedControl size="small" options={seg(LAYOUT_OPTIONS.map((o) => ({ id: o.id, label: o.id === 'stacked' ? '1 column' : o.id === 'columns' ? '2 columns' : o.id === 'columns-settings' ? 'Radiant new' : '2 columns, original' })))} value={layout} onChange={(v) => onLayout(v as HookLayout)} /></Row>
                <Row label="Hero"><SegmentedControl size="small" options={seg(HERO_OPTIONS)} value={hero} onChange={(v) => onHero(v as HeroStyle)} /></Row>
                {hero === 'animation' && <Row label="Animation"><div className={styles.gearSelect}><Select fullWidth size="small" options={ANIMATION_OPTIONS} value={animation} onChange={(v) => onAnimation(v as AnimationStyle)} aria-label="Which animation" /></div></Row>}
                {hero === 'icon' && <Row label="Icon"><div className={styles.gearSelect}><Select fullWidth size="small" options={ICON_OPTIONS} value={icon} onChange={(v) => onIcon(v as IconStyle)} aria-label="Which icon" /></div></Row>}
                <Row label="Background"><SegmentedControl size="small" options={seg(BACKGROUND_OPTIONS.map((o) => ({ id: o.id, label: o.id === 'dots' ? 'Dots' : o.id === 'lines' ? 'Lines' : 'None' })))} value={background} onChange={(v) => onBackground(v as HookBackground)} /></Row>
                <Row label="Box"><SegmentedControl size="small" options={seg(HOOK_BOX_OPTIONS.map((o) => ({ id: o.id, label: o.id === 'original' ? 'Original' : o.id === 'receipt' ? 'Receipt' : 'Calculator' })))} value={boxStyle} onChange={(v) => onBoxStyle(v as HookBoxStyle)} /></Row>

                <Divider />
                <Typography variant="overline" color="gray-light" noMargin>DataCache page</Typography>
                <Row label="Earlier designs">
                  <SegmentedControl size="small" options={[{ id: 'v1', label: 'v1' }, { id: 'v2', label: 'v2' }]} value={EARLIER.some((o) => o.id === version) ? version : ''} onChange={(v) => onVersion(v as PageVersion)} />
                </Row>
                    <Row label="Title tag">
                  <SegmentedControl size="small" options={TITLE_TAG_OPTIONS.map((o) => ({ id: o.id, label: o.label }))} value={titleTag} onChange={(v) => onTitleTag(v as TitleTag)} />
                </Row>
                <Row label="Plan line">
                  <SegmentedControl size="small" options={seg(PLAN_LINE_OPTIONS)} value={planLine} onChange={(v) => onPlanLine(v as PlanLine)} />
                </Row>
                <Row label="Saving column, small orgs"><SegmentedControl size="small" options={[{ id: 'hide', label: 'Hidden' }, { id: 'show', label: 'Shown' }]} value={savingForAll ? 'show' : 'hide'} onChange={(v) => onSavingForAll(v === 'show')} /></Row>
                <Row label="Proposed designs">
                  <div className={styles.gearSelect}>
                  <Select
                    fullWidth
                    size="small"
                    options={PROPOSED.map((o) => ({ id: o.id, label: o.label.replace('Banner · ', '') }))}
                    value={PROPOSED.some((o) => o.id === version) ? version : undefined}
                    placeholder="Pick a banner"
                    onChange={(v) => onVersion(v as PageVersion)}
                    aria-label="Proposed designs"
                  />
                  </div>
                </Row>
              </>
            )}
          </Vertical>
        </Card>
      )}
      <Button variant="secondary" icon="settings" iconOnly aria-label="Prototype settings" onClick={() => setOpen((v) => !v)}>
        Prototype settings
      </Button>
    </div>
  );
};

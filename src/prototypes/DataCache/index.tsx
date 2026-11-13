import React, { useState } from 'react';
import { NoData } from '@/components';
import { Shell, NAV_LABELS, type NavBadge } from './components/Shell';
import { ProtoMenu, CACHE_STATE_MODEL, type CacheStateId, type PageVersion } from './components/ProtoMenu';
import type { ReadingOrder } from './components/CachingTab';
import type { ModelsView } from './components/DataCacheViewV3';
import type { HookBoxStyle } from './components/HookBoxes';
import type { HeroStyle, HookLayout, HookBackground, AnimationStyle, IconStyle } from './components/CachingHook';
import { DataCacheView } from './components/DataCacheView';
import { DataCacheViewV2 } from './components/DataCacheViewV2';
import { DataCacheViewV3, defaultOrgEstimate, type TitleTag, type PlanLine } from './components/DataCacheViewV3';
import { DataObjectsView } from './components/DataObjectsView';
import { ModelView } from './components/ModelView';
import { DataCacheViewLive4Nov } from './components/DataCacheViewLive4Nov';
import type { Limit } from './components/LimitBanner';
import { orgs, plan } from './data';
import { defaultEstimate } from './utils';
import { JUMPS, SCENARIOS, type ScenarioId } from './scenarios';
import type { DataModel, EstimateInputs } from './types';

/**
 * Data Cache
 *
 * ThoughtSpot's data caching offering, for the product-led motion (Nov 2026).
 * The caching workflow is Pulse's: Cache Model on a model's Caching tab, the
 * Caching Settings modal, cached / failed / model-changed / not-cacheable states,
 * run history, purge and disable. What is new is the empty states, which are now
 * hooks: the Data Cache page says what the plan includes and what caching each
 * model would save, and the Caching tab makes the case before the button.
 *
 * Started from the Pulse handoff (src/prototypes/NearStore, frozen) as a copy,
 * plus the PLG reference (Data Cache Hook.html, 2 Nov). Created: 2026-11-03
 */

type Origin = 'objects' | 'datacache';
type View =
  | { kind: 'objects' }
  | { kind: 'datacache' }
  | { kind: 'other'; id: string }
  | { kind: 'model'; modelId: string; origin: Origin; openSettings?: boolean };

export const DataCache: React.FC = () => {
  // Deep links for the spec and for devs: ?scenario=global&limit=hours&enabled=0&model=<id>
  const params = new URLSearchParams(window.location.search);
  const initialScenario = SCENARIOS.some((x) => x.id === params.get('scenario')) ? (params.get('scenario') as ScenarioId) : 'retail';
  const initialLimit: Limit = params.get('limit') === 'hours' || params.get('limit') === 'storage' ? (params.get('limit') as Limit) : 'none';
  const [scenarioId, setScenarioId] = useState<ScenarioId>(initialScenario);
  const [version, setVersion] = useState<PageVersion>('modal');
  const [orgEstimates, setOrgEstimates] = useState<Record<string, EstimateInputs>>({});
  const [boxStyle, setBoxStyle] = useState<HookBoxStyle>('calculator');
  const [hero, setHero] = useState<HeroStyle>('none');
  const [animation, setAnimation] = useState<AnimationStyle>('planes');
  const [icon, setIcon] = useState<IconStyle>('figma');
  const [layout, setLayout] = useState<HookLayout>('columns-settings');
  const [background, setBackground] = useState<HookBackground>('none');
  const [navBadge, setNavBadge] = useState<NavBadge>('token');
  const [titleTag, setTitleTag] = useState<TitleTag>('none');
  const [planLine, setPlanLine] = useState<PlanLine>('plain');
  const [enabled, setEnabled] = useState(params.get('enabled') !== '0');
  const [limit, setLimit] = useState<Limit>(initialLimit);
  // Compare (11 Nov): 'live' shows the page as deployed on 4 Nov (20f4e6f), frozen.
  const DESIGNS = ['original', 'live', 'I', 'F', 'J2', 'K'] as const;
  type Design = (typeof DESIGNS)[number];
  const [design, setDesign] = useState<Design>((DESIGNS as readonly string[]).includes(params.get('design') ?? '') ? (params.get('design') as Design) : 'I');
  const [savingForAll, setSavingForAll] = useState(false);
  const [oneLine, setOneLine] = useState(true); // try one-line values (Abhinav, 13 Nov); Two lines in the gear
  const [promoTitle, setPromoTitle] = useState<'large' | 'page'>('page');
  const [modelsView, setModelsView] = useState<ModelsView>('segmented');
  const [settingsLook, setSettingsLook] = useState<'new' | 'original'>('new');
  const [filledLook, setFilledLook] = useState<'new' | 'original'>('new');
  const [readingOrder, setReadingOrder] = useState<ReadingOrder>('before');
  const [sectionButtons, setSectionButtons] = useState<'small' | 'basic'>('basic');
  const [modelsByOrg, setModelsByOrg] = useState<Record<string, DataModel[]>>(() =>
    Object.fromEntries(Object.values(orgs).map((o) => [o.id, o.models])),
  );
  const [view, setView] = useState<View>(() => (params.get('model') ? { kind: 'model', modelId: params.get('model')!, origin: 'objects' } : { kind: 'datacache' }));
  const [hookHighlight] = useState(0);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const org = orgs[scenario.org];
  const models = modelsByOrg[org.id];

  const updateModel = (next: DataModel) =>
    setModelsByOrg((prev) => ({ ...prev, [org.id]: prev[org.id].map((m) => (m.id === next.id ? next : m)) }));

  const openModel = (modelId: string, origin: Origin, openSettings = false) => {
    if (!modelId) {
      setView({ kind: 'objects' });
      return;
    }
    setView({ kind: 'model', modelId, origin, openSettings });
  };
  const navigate = (id: string) => {
    if (id === 'objects' || id === 'datacache') setView({ kind: id });
    else setView({ kind: 'other', id });
  };
  // Learn more will open the documentation page later; for now it goes nowhere (Vivek, 4 Nov).
  const learnMore = () => {};
  const pickScenario = (id: ScenarioId) => {
    setScenarioId(id);
    setView({ kind: 'datacache' });
  };
  // Views built around cached models (Original, Cached models only, Both tables): when picked while
  // the scenario has nothing cached, move to "Models cached" so the cached table has rows (Vivek,
  // 11 Nov). Only on picking the view — choosing Retail afterwards is left alone.
  const noneCached = !models.some((m) => m.cache);
  const pickDesign = (d: typeof design) => {
    setDesign(d);
    if (d === 'original' && noneCached) setScenarioId('cached');
  };
  const pickModelsView = (v: ModelsView) => {
    setModelsView(v);
    if ((v === 'cachedOnly' || v === 'both') && noneCached) setScenarioId('cached');
  };
  // The handoff design: what the gear returns to when Design explorations is switched off.
  const lockDesign = () => {
    setVersion('modal'); setBoxStyle('calculator'); setHero('none'); setAnimation('planes'); setIcon('figma');
    setLayout('columns-settings'); setBackground('none'); setNavBadge('token'); setTitleTag('none'); setPlanLine('plain');
    setSavingForAll(false);
    if (SCENARIOS.find((x) => x.id === scenarioId)?.exploration) setScenarioId('claims');
  };
  const resetScenario = () => {
    setModelsByOrg((prev) => ({ ...prev, [org.id]: org.models }));
    setOrgEstimates((prev) => { const next = { ...prev }; delete next[org.id]; return next; });
    setView({ kind: 'datacache' });
  };
  // Caching tab state (12 Nov): switch to "Models cached" and open the model in that state.
  // State picker (Vivek, 12 Nov): the same model, Dunder Mifflin Sales, in each state. Every pick
  // starts from the scenario's own models and rewrites only that model's cache.
  const [pickedState, setPickedState] = useState<CacheStateId | ''>('');
  const openCacheState = (id: CacheStateId) => {
    const base = orgs.cached.models;
    const dunder = base.find((m) => m.id === CACHE_STATE_MODEL)!;
    const blocked = base.find((m) => m.id === 'csat-survey-uploads')!.cacheability;
    const c0 = dunder.cache!;
    const done = c0.runs.filter((r) => r.status !== 'In progress'); // runs that finished
    // Error run on Dunder's own tables: the first table fails (note borrowed from Financial Ledger's error).
    const ok = done.find((r) => r.runType === 'Scheduled')!;
    const errorRun = {
      ...ok, id: 'dm-err', startTime: '1 hr ago', endTime: '45 min ago', rows: undefined, status: 'Error' as const,
      tableResults: ok.tableResults.map((r, i) => (i === 0 ? { ...r, status: 'Error' as const, rows: 0, sizeMB: 0, durationSec: 12, note: 'Source query timed out after 600s on partition scan' } : r)),
    };
    const next: DataModel =
      id === 'notCached' ? { ...dunder, cache: undefined }
      : id === 'notCacheable' ? { ...dunder, cache: undefined, cacheability: blocked }
      : id === 'pending' ? { ...dunder, cache: { ...c0, status: 'cached', runs: [], cacheSizeMB: 0, rowCount: 0 } }
      : id === 'inProgress' ? dunder
      : id === 'cached' ? { ...dunder, cache: { ...c0, runs: done, lastRunStatus: 'Success' } }
      : id === 'error' ? { ...dunder, cache: { ...c0, runs: [errorRun, ...done], lastRunStatus: 'Error' } }
      : id === 'modelChanged' ? { ...dunder, cache: { ...c0, status: 'paused', runs: done, lastRunStatus: 'Success' } }
      : { ...dunder, cache: { ...c0, status: 'purged', runs: done, cacheSizeMB: 0, rowCount: 0, lastRunStatus: 'Success' } };
    setModelsByOrg((prev) => ({ ...prev, cached: base.map((m) => (m.id === CACHE_STATE_MODEL ? next : m)) }));
    setScenarioId('cached');
    setPickedState(id);
    setView({ kind: 'model', modelId: CACHE_STATE_MODEL, origin: 'datacache' });
  };
  const cacheState: CacheStateId | '' =
    scenarioId === 'cached' && view.kind === 'model' && view.modelId === CACHE_STATE_MODEL ? pickedState : '';
  const jump = (id: 'heavy' | 'low') => {
    const j = JUMPS.find((x) => x.id === id)!;
    setScenarioId(j.scenario);
    setView({ kind: 'model', modelId: j.modelId, origin: 'objects' });
  };

  const activeNav = view.kind === 'model' ? view.origin : view.kind === 'other' ? view.id : view.kind;

  const renderContent = () => {
    if (view.kind === 'datacache' && design === 'live') {
      return (
        <DataCacheViewLive4Nov
          org={org}
          models={models}
          plan={plan}
          enabled={enabled}
          banner="modal"
          titleTag="none"
          planLine="plain"
          limit={limit}
          savingForAll={savingForAll}
          estimate={orgEstimates[org.id] ?? defaultOrgEstimate(org)}
          onEstimate={(next) => setOrgEstimates((prev) => ({ ...prev, [org.id]: next }))}
          onOpenModel={(id) => openModel(id, 'datacache')}
          onCacheModel={(id) => openModel(id, 'datacache', true)}
        />
      );
    }
    if (view.kind === 'datacache' && version !== 'v1' && version !== 'v2') {
      return (
        <DataCacheViewV3
          key={org.id} /* re-pick the landing tab per org (13 Nov) */
          org={org}
          models={models}
          plan={plan}
          enabled={enabled}
          banner={version}
          titleTag={titleTag}
          planLine={planLine}
          limit={limit}
          promo={design === 'live' || design === 'original' ? 'I' : design}
          original={design === 'original'}
          modelsView={modelsView}
          promoTitle={promoTitle}
          savingForAll={savingForAll}
          estimate={orgEstimates[org.id] ?? defaultOrgEstimate(org)}
          onEstimate={(next) => setOrgEstimates((prev) => ({ ...prev, [org.id]: next }))}
          onOpenModel={(id) => openModel(id, 'datacache')}
          onCacheModel={(id) => openModel(id, 'datacache', true)}
        />
      );
    }
    if (view.kind === 'datacache' && version === 'v2') {
      return (
        <DataCacheViewV2
          org={org}
          models={models}
          plan={plan}
          enabled={enabled}
          showList={scenario.list}
          onOpenModel={(id) => openModel(id, 'datacache')}
          onOpenObjects={() => setView({ kind: 'objects' })}
          onCacheModel={(id) => openModel(id, 'datacache', true)}
          highlightKey={hookHighlight}
        />
      );
    }
    if (view.kind === 'datacache') {
      return (
        <DataCacheView
          org={org}
          models={models}
          plan={plan}
          enabled={enabled}
          showList={scenario.list}
          onOpenModel={(id) => openModel(id, 'datacache')}
          onCacheModel={(id) => openModel(id, 'datacache', true)}
          highlightKey={hookHighlight}
        />
      );
    }
    if (view.kind === 'objects') {
      return <DataObjectsView models={models} onOpenModel={(id) => openModel(id, 'objects')} />;
    }
    if (view.kind === 'other') {
      return <NoData title={NAV_LABELS[view.id] ?? view.id} description="Not part of this prototype. Data objects and DataCache are the pages that are built." />;
    }
    const found = models.find((m) => m.id === view.modelId);
    if (!found) return null;
    // One rate and one "queries served from cache" % across the DataCache page and every model's
    // calculator (Vivek, 12 Nov). Compute hours stay the model's own (read-only).
    const orgEst = orgEstimates[org.id] ?? defaultOrgEstimate(org);
    const model: DataModel = { ...found, estimate: { ...(found.estimate ?? defaultEstimate(found)), ratePerHour: orgEst.ratePerHour, hitPct: orgEst.hitPct } };
    const changeModel = (next: DataModel) => {
      if (next.estimate && (next.estimate.ratePerHour !== orgEst.ratePerHour || next.estimate.hitPct !== orgEst.hitPct)) {
        setOrgEstimates((prev) => ({ ...prev, [org.id]: { ...orgEst, ratePerHour: next.estimate!.ratePerHour, hitPct: next.estimate!.hitPct } }));
      }
      updateModel(next);
    };
    return (
      <ModelView
        key={`${model.id}-${view.openSettings ? 'settings' : 'view'}`}
        model={model}
        onChange={changeModel}
        plan={plan}
        enabled={enabled}
        limit={limit}
        onLearnMore={learnMore}
        autoOpenSettings={view.openSettings}
        boxStyle={boxStyle}
        hero={hero}
        animation={animation}
        icon={icon}
        layout={layout}
        background={background}
        settingsLook={settingsLook}
        filledLook={filledLook}
        readingOrder={readingOrder}
        oneLine={oneLine}
        sectionButtons={sectionButtons}
      />
    );
  };

  return (
    <>
      <Shell active={activeNav} onNavigate={navigate} navBadge={navBadge} sunken={view.kind === 'model'}>
        {renderContent()}
      </Shell>
      <ProtoMenu version={version} onVersion={setVersion} boxStyle={boxStyle} onBoxStyle={setBoxStyle} hero={hero} onHero={setHero} animation={animation} onAnimation={setAnimation} icon={icon} onIcon={setIcon} layout={layout} onLayout={setLayout} background={background} onBackground={setBackground} navBadge={navBadge} onNavBadge={setNavBadge} titleTag={titleTag} onTitleTag={setTitleTag} planLine={planLine} onPlanLine={setPlanLine} scenario={scenarioId} onScenario={pickScenario} enabled={enabled} onEnabled={setEnabled} limit={limit} onLimit={setLimit} design={design} onDesign={pickDesign} modelsView={modelsView} onModelsView={pickModelsView} promoTitle={promoTitle} onPromoTitle={setPromoTitle} settingsLook={settingsLook} onSettingsLook={setSettingsLook} filledLook={filledLook} onFilledLook={setFilledLook} readingOrder={readingOrder} onReadingOrder={setReadingOrder} oneLine={oneLine} onOneLine={setOneLine} cacheState={cacheState} onCacheState={openCacheState} sectionButtons={sectionButtons} onSectionButtons={setSectionButtons} savingForAll={savingForAll} onSavingForAll={setSavingForAll} onJump={jump} onReset={resetScenario} onLockDesign={lockDesign} />
    </>
  );
};

export default DataCache;

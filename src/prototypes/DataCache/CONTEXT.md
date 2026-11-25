# DataCache — session context (read at session start)

Last updated: 2026-11-25

> **Live product, live prototype.** DataCache has shipped, and this prototype is the one the team
> refers to. Treat every change as visible: small, deliberate, and only what Vivek asks for.
> At the end of a session, update **Status**, **Decisions** and **Open items** below.

## What it is
ThoughtSpot's data caching offering for the **product-led (PLG) motion**. A customer caches a model
into ThoughtSpot's own data store instead of querying it live, which cuts warehouse cost and speeds
up loads. The caching workflow itself is Pulse's and is unchanged. What's new is the **empty states
turned into hooks**: the DataCache page shows what the plan includes and what caching each model
would save, and the Caching tab makes the case before the Cache Model button.

## Lineage
| Stage | Where | State |
|---|---|---|
| **SpotCache** (May 2026) — the original v1 | `~/DataCache/reference/spotcache-prototype.html` | Historical. |
| **AgentDB → Near Store → Pulse** (Jul–Aug 2026) | `src/prototypes/NearStore/` | **Shipped and frozen.** Engineering built from commit `06c51de`. Don't edit without Vivek's say-so. |
| **DataCache** (Nov 2026, PLG) | `src/prototypes/DataCache/` (this folder) | Started 3 Nov as a copy of the Pulse handoff, plus the PM's PLG reference from 2 Nov. |

**Not part of this workstream** (they share caching code, but they're separate products): SpotterPrep,
Data Studio (all versions), and the AgentDB standalone product (AgentDBMVP, AgentDBStore).

## Where to find things
- **Route:** `/playground/DataCache` · registry id `DataCache` in `registry-mine.ts`
- **Deep links per state:** `?scenario=retail|global|claims|claims-list|cached`, `?limit=hours|storage`,
  `?enabled=0`, `?model=<id>`
- **Prototype settings:** the gear (bottom-left) opens on States. The design explorations sit behind one
  switch, and turning it off returns to the handoff design.
- **Code:** `index.tsx` (shell + view state) · `data.ts` (orgs, models, plan) · `scenarios.ts` ·
  `utils.ts` (estimate formulas) · `types.ts` · `styles.ts`
- **Main components:** `DataCacheViewV3` (the DataCache page, current) · `CachingHook` + `HookBoxes`
  (Caching tab hook) · `EstimateModal` · `LimitBanner` · `CachingSettingsModal` · `RunHistoryModal` ·
  `ProtoMenu` (gear). Older page versions: `DataCacheView`, `DataCacheViewV2`, `DataCacheViewLive4Nov`.
- **Handoff spec:** `handoff-spec.draft.tsx`. **Parked** since 5 Nov, and not updated for compute hours.
  Rename it to `spec.tsx` to bring back the Prototype / Spec switch.
- **Explorations:** `docs/` (heroes, banners, calculators, icons, savings visuals, empty states,
  design review) + Figma reference PNGs.
- **Pulse history docs** (in `NearStore/`): Radiant audit (14 Jul), caching UI fixes, feedback
  collations (7 Jul), team action items (4 Aug), decision memo, use cases.

## Status
- **Shipped:** the DataCache prototype and its updates (4–13 Nov).
- **UI audit:** done. `~/DataCache/ui-audit/DataCache-UI-fixes.html` ("Data Cache UI fixes", 12 Nov). Pulse's
  Radiant audit is in `NearStore/2026-07-14-radiant-audit.md`. DataCache had a Radiant alignment pass
  on 11 Nov.
- **Mixpanel events:** live. See **Tracking** below.
- **Early adoption (19 Nov, from Keshav's board):** about 32 models cached, 29 of them with the default
  settings, which validates the one-click approach.

## Tracking (Mixpanel)
- **Event spec:** `2026-08-12-mixpanel-event-tracking.md`, written by Vivek and shared with Keshav Gupta
  in a Slack DM on 12 Aug (Slack file F0BPPNCV9L2). It isn't on disk any more, so download it from Slack.
  The goal was an adoption funnel: open Caching tab → open cache modal → complete caching.
- **Implementation:** Keshav's PR "Mixpanel Events for agent-db caching tab and pulse",
  galaxy.corp.thoughtspot.com/dev/scaligent/pull/67383 (18 Aug, #growth-ops).
- **Board:** "Agent DB caching and the DataCache Usage",
  mixpanel.com/project/1429309/view/113611/app/boards#id=11655339 (shared 18 Nov in #rnd-data-agentdb).
  It shows Caching tab and DataCache page use per cluster, and cache action success or failure by
  cluster, release and model.

## Other DataCache files outside the repo — `~/DataCache/`
Large or reference files live here, not in git, so they stay off the public remote.
- `reference/Data Cache Hook.html` — the PM's PLG reference (2 Nov) that DataCache was built from
- `reference/data_cache_hook_prototype.html` (14 Oct) — an earlier hook prototype
- `reference/spotcache-prototype.html` (14 May) — **SpotCache, the original v1**
- `ui-audit/DataCache-UI-fixes.html` — the UI audit (12 Nov)
- `film/` — the launch teaser `datacache-teaser.mp4` (13 Nov) plus its plan, stills, music and assets
- `pulse-screenshots-jul-2026/` — 45 Pulse-era screenshots (2–14 Jul), named `agentdb-*.png`
- Background: `~/Downloads/AgentDB - Vision and architecture - Nov 2026.pdf`

New DataCache reference files, exports and screenshots go in `~/DataCache/`, not Downloads or the home folder.
- **Uncommitted (25 Nov):** `components/primitives.tsx`. In progress also spins when the one-line value
  appends a time, e.g. "In progress (Just now)".

## Decisions (settled — don't reopen without asking)
**Naming and copy**
- **DataCache** is one word: the product name in the nav, title and basis line.
- "Estimated cost savings" for the banner, box and column titles. "Estimate your savings" for the action.
  Savings figures use the "$X–$Y/yr" format.
- Status words are `In progress` / `Success` / `Error` (from Pulse). The CTA is **Cache Model**.
- "Compute hours", never "query hours".

**Savings model**
- Saving = compute hours × $ per compute hour × 12 × % of queries served from cache.
- Default rate **$3 per warehouse compute hour**. The user's rate is shared everywhere: the cost-avoided
  tile, the Not cached table, and every Caching tab calculator.
- **80–90% served from cache.** The slider defaults to 90, and the help text says "Most models reach
  80 to 90%".
- The banner title is fixed at "Save up to 90%" and doesn't follow the slider.
- Compute hours are read-only in the calculators. The Caching tab, banner and estimate modal show the
  same figure and basis line.

**DataCache page**
- Models switch reads **Not cached | Cached**. It lands on Cached when more than 5 models are cached.
- The compute hours and queries columns stay, shown as "—" for models that can't be cached. Cache Model
  is disabled on those.
- Plan limit reached (hours or storage): a warning banner with no button (contact sales). Rows show
  Paused, Next run reads "Paused (resumes 1 Dec)", and Refresh cache is disabled.

**Caching tab and settings**
- "Radiant new" is the default version. Settings values are on one line, e.g.
  "Daily, 9:00 AM (excluding weekends)" and "Error (1 hr ago) View details".
- In progress uses the Radiant contextual spinner, not a static clock.
- Run history and run details have one fixed height (6 rows, max 80% of the window). The header is
  pinned, and Back + Close sit in the footer.

**Inherited from Pulse** (see `NearStore/CONTEXT.md`): cache scope is by time window only, window
durations are 1 / 3 / 6 / 13 months, "Also cache now" appears on create only, and there's no red page
banner on failure.

## Open items
- [ ] Add links: Figma, Jira / PRD
- [ ] Download the Mixpanel event spec from Slack and keep a copy with the DataCache docs
- [ ] Decide whether to update and un-park the handoff spec (`handoff-spec.draft.tsx`)
- [ ] Commit the `primitives.tsx` spinner fix
- [ ] Pending leadership (from 4 Nov): the units rule and the coverage follow-up

## How to work here
- **Branch:** `prototype/data-studio`. Commit messages start with `Data Cache:`.
- **Remotes:** push to `origin` (ThoughtSpot's internal galaxy server). `github` (github.com/Vivek-sahi)
  is a **public** repo, last updated 4 Nov. Never push DataCache work there unless Vivek confirms it's
  cleared to be public. Don't push to `upstream`, `komal` or `simran`.
- **Run:** `npx vite`. **Verify:** `npm run build` passes.
- Radiant components and tokens only. Sentence case. Light and dark mode both work.
- Never import from `src/prototypes/NearStore/`. It's frozen; copy anything you need instead.

## Change log
- **2026-11-25** — CONTEXT.md created; DataCache sidebar section set up as the hub. Added links to the
  Mixpanel spec, PR, board and UI audit. Gathered the loose DataCache files into `~/DataCache/`.
- **2026-11-19** — Mixpanel shows about 32 models cached, 29 with default settings.
- **2026-11-18** — Keshav shares the Mixpanel board for DataCache usage.
- **2026-11-13** — The DataCache teaser film.
- **2026-11-13** — Cached first, one-line settings values, fixed-height run history.
- **2026-11-12** — Savings follow the user's rate and the served %; compute hours columns restored.
- **2026-11-11** — Radiant alignment pass + 12 Nov rulings.
- **2026-11-04** — PLG version of Pulse: hooks, calculator, limits, banners, compute hours at $3/h,
  DataCache naming, 80–90% served; spec drafted and parked.

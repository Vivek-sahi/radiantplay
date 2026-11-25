# DataCache — session context (read at session start)

Last updated: 2026-11-25

> **Phase: monitoring.** DataCache has shipped. Design's part is done, and the work now is watching how
> customers use it (see **Monitoring**). Engineering built straight from this prototype, so treat any
> change as visible: small, deliberate, and only what Vivek asks for.
> At the end of a session, update **Status**, **Monitoring**, **Open items** and the **Change log**.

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
- **No written spec, Figma, Jira or PRD.** Engineering shipped directly from this prototype. The draft
  handoff spec was deleted on 25 Nov; it's in git history if ever needed.
- **Keshav's change doc:** "Caching Hook" (Google Doc), linked from his 16 Nov deploy note in
  #rnd-data-agentdb: docs.google.com/document/d/1vV_SnMPGjOPCWrKK0lLi4rIBfjX_ObExDMOrQWoM_A0
- **Explorations:** `docs/` (heroes, banners, calculators, icons, savings visuals, empty states,
  design review) + Figma reference PNGs.
- **Pulse history docs** (in `NearStore/`): Radiant audit (14 Jul), caching UI fixes, feedback
  collations (7 Jul), team action items (4 Aug), decision memo, use cases.

## Status
- **Shipped.** Engineering built it straight from this prototype (4–13 Nov). Keshav deployed the
  redesign on 16 Nov behind the LaunchDarkly flags `planComputeHours` and `costPerComputeHourUsd`.
- **UI review:** done. Vivek's detailed UI audit (bugs and differences between the build and the design,
  each labelled new or old bug). Local copy: `~/DataCache/ui-audit/DataCache-UI-fixes.html`. Shared twice:
  - **11 Nov**, DM with Keshav: `DataCache-UI-fixes.html`, with the proposed design link.
    thoughtspot.enterprise.slack.com/files/U08SQLU7V0A/F0CGW0SCXQ9/datacache-ui-fixes.html
  - **17 Nov**, #rnd-data-agentdb: `index.html`, after testing the deployed build (caching and disabling
    failed with axios 500/404; that round focused on the DataCache page only).
    thoughtspot.enterprise.slack.com/files/U08SQLU7V0A/F0CJ09T38KH/index.html
  - 18 Nov, #rnd-data-agentdb: Vivek signed off the copy and UI changes. Pulse's Radiant audit is in `NearStore/2026-07-14-radiant-audit.md`.
- **Mixpanel events:** live. See **Tracking** and **Monitoring** below.
- **Design work is done.** Nothing is pending from design or leadership. Harviish asked on 12 Nov to hold
  new UI changes so Keshav can finish what's in flight.

## Tracking (Mixpanel)
- **Event spec:** `2026-08-12-mixpanel-event-tracking.md`, written by Vivek and shared with Keshav Gupta
  in a Slack DM on 12 Aug (Slack file F0BPPNCV9L2). It isn't on disk any more, so download it from Slack.
  The goal was an adoption funnel: open Caching tab → open cache modal → complete caching.
- **Implementation:** Keshav's PR "Mixpanel Events for agent-db caching tab and pulse",
  galaxy.corp.thoughtspot.com/dev/scaligent/pull/67383 (18 Aug, #growth-ops).
- **Board:** "Agent DB caching and the DataCache Usage",
  mixpanel.com/project/1429309/view/113611/app/boards#id=11655339 (shared 18 Nov in #rnd-data-agentdb).
  It shows Caching tab and DataCache page use per cluster, and cache action success or failure by
  cluster, release and model. Vivek and Harviish don't have access yet (Harviish asked in #ask-it on
  19 Nov).

## Monitoring — where to look for signals
**1. ThoughtSpot data (works for Vivek today, through the ThoughtSpot MCP in Claude)**
- Model: **Mixpanel Daily Events** (guid `be9f7413-cb79-4627-98ce-1844f5a8209e`). Mixpanel events joined
  to Salesforce clusters and accounts, aggregated daily.
- DataCache events: `caching-tab-loaded` → `cache-settings-modal-opened` → `cache-action-clicked` /
  `cache-action-failed`, plus `cache-run-history-viewed`, `cache-run-details-viewed` and
  `cache-learn-more-clicked`. No event for the DataCache page itself shows up yet.
- Ignore look-alike names that aren't DataCache: `chart-loaded-from-cache`, `chart-cache-skipped`,
  `cache-background-refresh-*`, `liveboard-cache-refresh`, `lru-cache-limit-hit`, `csv-upload-cache-cleared`.
- Ask, for example: "event count by cluster and event name for <the events above> in the last 30 days".
- **Snapshot, 26 Oct–25 Nov 2026:**

  | Event | ipipeline-west | aws-preview-cell | Total |
  |---|---|---|---|
  | caching-tab-loaded | 134 | 45 | 179 |
  | cache-settings-modal-opened | 48 | 10 | 58 |
  | cache-action-clicked | 155 | 59 | 214 |
  | cache-action-failed | 25 | — | 25 |
  | cache-run-history-viewed | 63 | 10 | 73 |
  | cache-run-details-viewed | 45 | 1 | 46 |
  | cache-learn-more-clicked | 2 | — | 2 |

  Only two clusters so far. iPipeline is the first live customer; aws-preview-cell is likely internal.

**2. Slack**
- **#tech-datacache:** the one channel for everything DataCache: enablement requests, the waitlist,
  customer questions and field resources (bookmarked at the top).
- **#rnd-data-agentdb:** engineering and product updates. Harviish posts customer numbers here, e.g.
  "Data Cache, first customer numbers" (20 Nov): iPipeline live with 10 models cached, 109M rows,
  7.5 GB, all on daily refresh, but 31% of actions failed (17 of 55) on 26.11.0.cl-97.
  The post doesn't name its source. Its detail (saves, disables, refreshes, FAILED and CORRUPTED states,
  peak concurrent caches) matches the event properties on Keshav's Mixpanel board, which Harviish asked
  for access to the evening before, so the board is the likely source. In the thread, Ashok listed known
  bugs (a P1 where a username longer than 36 characters blocks caching, timeouts, rollback race, error
  codes), and Dmitrii called for stabilization ahead of any new development.
- **#operations-agentdb:** production rollout. Dmitrii, 24 Nov: 1–2 single-atom rollouts first (nearest
  15 Dec, EMEA), then everywhere in bulk.
- **#ask-pricing:** pricing (Rob Davis, 18 Nov). SpotCache is being retired from sales. DataCache is
  priced on compute hours: 1,000 hours a month plus 500 GB free, then $1k a month per extra 1,000 hours
  (storage goes to 5 TB).
- Search tip: `datacache after:<date>` or `from:@harviish.rao` in those channels.

**3. Mixpanel board** (above), once access is granted.

**Weekly update (automated).** The scheduled task `datacache-weekly-update` runs every Monday at about
9:05 AM while the Claude app is open. It pulls the data above plus Slack, saves
`~/DataCache/weekly/<date>.md`, and leaves a Slack draft in Vivek's own DM to share with the team. It
never posts. The baseline is `~/DataCache/weekly/2026-11-25-baseline.md`.

**What the ThoughtSpot data can and can't answer:**
- ✅ Adoption: accounts, clusters and unique users per event, daily or weekly
- ✅ Usage funnel: Caching tab → settings → action → failure, by unique users
- ✅ Reliability: failure rate by ThoughtSpot release
- ✅ Retention: whether accounts and users come back week over week (needs a few weeks of data)
- ❌ Which action (cache, refresh, purge or disable), model counts, default vs custom settings, rows and
  size cached, and DataCache page views. Event properties are empty in this model, and the page has no
  event. These live in Keshav's Mixpanel board or Harviish's Slack posts.
- ⏳ **Queries served from cache:** the ThoughtSpot model "GTM Callhome Stats" (guid
  `b052ca34-57f9-44ed-86b9-4891d3d4b1cd`) has a "Query Stats Is From Data Cache" flag, but it returned
  no rows on 25 Nov. Once it fills in, it's the best value signal. The weekly task checks it.
- **Models cached, rows and size: Slack only for now.** Last reported: iPipeline, 10 models, 109M rows,
  7.5 GB (Harviish, 20 Nov). Across all clusters, about 32 models, 29 with default settings (Keshav's
  board, 19 Nov).

**Rollout so far:** controlled rollout, enabled per cluster through the waitlist. Live in us-west-2 and,
from 25 Nov, US East 1. Internal clusters: champagne, sebe, pm-aws-v1, embed-1. Customers: iPipeline is
live, and AE outreach is under way for Amex GBT, Raymond James, Merck, TreviPay and others.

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
Design work is done. What's left is monitoring:
- [ ] Get Mixpanel board access (or ask Keshav for a weekly export)
- [ ] Watch the failure rate: 25 of 214 cache actions failed on ipipeline-west (26 Oct–25 Nov)
- [ ] Check whether the DataCache page has its own event (none found yet)
- [ ] Optional: download the Mixpanel event spec from Slack into `~/DataCache/`

## How to work here
- **Branch:** `prototype/data-studio`. Commit messages start with `Data Cache:`.
- **Remotes:** push to `origin` (ThoughtSpot's internal galaxy server). `github` (github.com/Vivek-sahi)
  is a **public** repo, last updated 4 Nov. Never push DataCache work there unless Vivek confirms it's
  cleared to be public. Don't push to `upstream`, `komal` or `simran`.
- **Deployed link:** radiantplay-nine.vercel.app/playground/DataCache, the link Keshav shared. It deploys
  from the public `github` remote, so it shows the 4 Nov state until that's pushed.
- **Run:** `npx vite`. **Verify:** `npm run build` passes.
- Radiant components and tokens only. Sentence case. Light and dark mode both work.
- Never import from `src/prototypes/NearStore/`. It's frozen; copy anything you need instead.

## Change log
- **2026-11-25** — CONTEXT.md created; DataCache sidebar section set up as the hub. Added links to the
  Mixpanel spec, PR, board and UI audit. Gathered the loose DataCache files into `~/DataCache/`.
  Moved to the monitoring phase: added where to find signals (ThoughtSpot Mixpanel model, Slack
  channels) and a first event snapshot. Deleted the parked handoff spec. Set up the Monday weekly update
  and wrote the baseline.
- **2026-11-24** — US East 1 deployed; production rollout plan shared (first atom 15 Dec, EMEA).
- **2026-11-20** — Harviish posts the first customer numbers: iPipeline live, 31% of actions failing.
- **2026-11-19** — Mixpanel shows about 32 models cached, 29 with default settings.
- **2026-11-18** — Keshav shares the Mixpanel board for DataCache usage.
- **2026-11-13** — The DataCache teaser film.
- **2026-11-13** — Cached first, one-line settings values, fixed-height run history.
- **2026-11-12** — Savings follow the user's rate and the served %; compute hours columns restored.
- **2026-11-11** — Radiant alignment pass + 12 Nov rulings.
- **2026-11-04** — PLG version of Pulse: hooks, calculator, limits, banners, compute hours at $3/h,
  DataCache naming, 80–90% served; spec drafted and parked.

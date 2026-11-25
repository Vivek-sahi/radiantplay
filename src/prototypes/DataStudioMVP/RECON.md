# Recon — Canvas · Spreadsheet · Query

_The working feedback doc from the 2026-08-20 session. A re-examination of the three surfaces
after the other PM's "Modelling Basics" doc and the external evidence review. **Nothing here is
decided until Vivek calls it** — items carry his call state explicitly._

**Companions (read there, not duplicated here):**
- `critical-evaluation.html` — the external evidence, graded and linked
- `jurisdiction-decisions.html` — the 10 add/change/remove items with pictures (R1, C1–C5, A1–A4)
- The PM's "Modelling Basics" PDF (`~/Downloads/Modelling Basics.pdf`) — the trigger

**Last updated:** 2026-08-20

---

## The frame — ⚠️ proposed, not ratified

One idea under everything: **some things in a model are rows, some are answers to questions.**
A grid can only show rows honestly. From that, three roles:

| Surface | Role | Creates | Shows |
|---|---|---|---|
| **Canvas** | Build the structure | Tables, joins | The shape of the model. Never blocked — explain, don't prevent |
| **Spreadsheet** | **The workbench** — the single creation surface | Formulas, filters, parameters (all born here, nowhere else — the 08-19 boundary stands) | Rows, honestly: live for row-shaped things, degrade states for the rest |
| **Query** | **The test bench** — the second preview | Nothing (answer Save already omitted by decision) | Answers: aggregates, LOD, windows, parameters — everything question-shaped |

Supporting precedent (from the session): **Excel drew the same line** when it grew a modeling
layer — Power Pivot calculated columns are row-level and live in the grid; DAX measures have no
cell value and only materialize in a pivot table. The pivot table is our Query.

**Call needed:** ratify the frame ("one workbench, two lenses"), or argue it.

---

## Canvas

**Stays:** drawn joins, crow's-feet cardinality, config in the modal, join-click previews,
never refusing a join (that stays a validate-don't-decide open question).

| Item | What | Call |
|---|---|---|
| A3 | Second join between the same pair (order date vs ship date) today does something **undefined**. Minimum: a designed message in the join-form slot. Full multi-path support later | ☐ open — rec: MVP message, capability later |
| #10 (existing queue) | Auto-propose cardinality — **now load-bearing**, not polish: C2's grain warning computed from hardcoded `many_to_one` asserts something never checked | ☐ open — rec: MVP |
| #9 (existing queue) | Make the four join types actually differ — prerequisite for outer-join work (C5) | ☐ open |
| A2 | Detect the two dangerous shapes (fan trap: measure-bearing 1:many chain; chasm trap: two measure-bearing tables sharing dimensions) from joins + column types. Feeds the sheet's states; nothing on the canvas blocks | ☐ open — rec: MVP |
| #15 (existing queue) | Join keys still invisible on canvas | ☐ open (pre-existing) |

---

## Spreadsheet

**Stays:** the authoring boundary (formulas, filters, parameters born here and nowhere else),
the merged one-surface data view, docked/expanded, live row-level formula columns (explicitly
endorsed by the PM's doc), row filters that actually filter.

| Item | What | Call |
|---|---|---|
| C1 | Jurisdiction states: grid-safe / grid-with-warning / no-honest-flat-preview, in the rows area, chrome stays mounted. Extends the existing "Model disabled until joined" pattern | ☐ open — rec: MVP |
| C2 | Fan-out grain signal: `repeats ×3` marker on coarser-grain measures + row-count note on join apply | ☐ open — rec: MVP |
| R1 | Filter on aggregate columns: disable with reason ("averages have no rows to filter — ask it in Query"). Row-level columns keep filters | ☐ open — rec: MVP |
| C3a | Refusal copy for question-defined formulas gets the real reason + "Preview in Query" link (evaluator already refuses the right functions — `GROUP_SUM`, `RANK`, `CUMULATIVE_SUM`) | ☐ open — rec: MVP |
| C3b | Simple aggregates render as a **summary value**, not a column of repeated cells. Excel idiom to steal: the status-bar / summary-cell convention | ☐ open — rec: Later |
| — | **Middle-path option** for running totals: render with the assumption declared ("ordered by date — changes with the question") instead of refusing. Friendlier than refusal, more honest than Excel. Alternative to C3a's refusal for this tier | ☐ open — genuine either-way call |
| C5 | Outer-join blanks read as designed ("— no spend yet"), sequenced behind #9 | ☐ open — rec: Later |

**Settles if the frame is ratified:** the hidden two-concept menu (`ConfigValues.spreadsheet`,
"where do formulas get made") — the merged surface wins with tiered feedback; the
preview-plus-tabs concept can be retired. ☐ open.

---

## Query

> ### ✅ Call made (Vivek, 2026-08-20): Query and Spreadsheet merge into **Search data**
> - The topbar **Query** button relabels to **Search data** and opens the product's existing
>   Search data screen (reference screenshot supplied — model column panel on the left, token
>   search bar, answer area, and a **Query | Spreadsheet** segmented pill at top center).
> - The **Spreadsheet becomes an option in that pill** — "Spreadsheet as part of Search data."
> - Rationale: **this screen already exists in the product** — big benefit, no new surface.
> - This absorbs C4: the "preview with a question" routes become a pill-segment switch inside
>   one destination. It also answers PRD workflow step 8's "Search data — position to be
>   decided": the position is the topbar, where Query was.
> ### ✅ Further calls (Vivek, later same day)
> - **The docked data view is removed entirely.** The process is linear: build on the canvas →
>   click Search data → test with query and spreadsheet. No preview band on the canvas.
> - **The Fields pane regains `+`** — create formula, filter, parameter from the canvas, via the
>   same modals Search data uses. Name stays **Fields** (he used "metrics panel" as a synonym).
> - **Search data's interaction model:** default is **no selection**. The user selects any
>   columns of the model — source columns, formulas, filters — and queries/visualizes that
>   selection to test it. **The organizing principle, Vivek's words:** *the canvas is a recipe
>   for making many datasets, not one dataset; query and spreadsheet are tools to test one
>   dataset at a time.* (Converges exactly with the other PM's "a model is a recipe" line.)
> - **Parked:** the Spreadsheet pill's exact behavior — revisit.
>
> ⚠️ **New opens created by removing the docked view** (it carried more than rows):
> - **Semantic review has no home** — the Data/Semantic toggle lived in the docked view's
>   header. Journey step 9 (check semantics) needs a new surface. Options tabled 2026-08-20:
>   (A) semantic mode in the Fields pane · (B) semantic tab in the table flyout · (C) third
>   segment inside Search data · (D) per-column on the canvas cards · (E) dedicated Semantics
>   stop/tab in the topbar. **Narrowed 2026-08-20 to two shapes:** the *tab* (sweep-first,
>   Canvas | Semantics) vs *node-first* (no tab — clicking a table card opens its panel with
>   per-column semantics + sample rows; formulas/parameters carry semantics via Fields-pane row
>   edit; canvas cards wear coverage indicators; the whole-model sweep is left as the
>   AI-readiness team's landing surface). Triggered by Vivek's observation that **clicking a
>   table card is now a dead interaction** with the docked preview gone. Rec: node-first +
>   indicators. Undecided.
> - **Join-moment feedback: resolved by principle** (Vivek, same day) — a row-count signal
>   can't prove correctness, so no join-time preview returns. Correctness = prevention at
>   config (auto-proposed cardinality, #10) + testing the dataset in Search data. "You test
>   datasets, not joins."
> - **Per-table row preview** (journey steps 3/5, "preview each table to check it") — table
>   flyout shows column names only; does quick row-checking move to Search data, or does the
>   flyout gain sample rows?
> - **Join-moment feedback** — the sheet used to show the drag-source table, then the joined
>   result on Apply ("preview catches the wrong cardinality"). Replacement signal needed at the
>   join itself (e.g., row-count line in the join modal / apply toast).
> - **Filter/formula markers** (funnel in column header, column ▾) only exist inside Search
>   data now — canvas-side edit/delete has to live in the Fields pane (row-level edit).
> - **Jurisdiction states (C1/C2/C3, R1) relocate into Search data's spreadsheet**, scoped to
>   the current selection rather than the whole model — smaller and more natural, same rules.
> - **Search data's empty state** — "default is no selection" makes the empty state the front
>   door of testing; needs design.

**Stays:** expanded Answer driven by the model's own fields, works pre-save via the save-first
dialog, creates nothing.

| Item | What | Call |
|---|---|---|
| C4 | Reposition: from "test step 8" to **the preview for everything question-shaped**. Contextual one-click entries from every degrade state (R1's hint, C1's banner, C3's refusal), pre-seeded with the relevant columns | ☐ open — rec: MVP |
| — | Copy can lean on the pivot-table analogy — "this formula needs a pivot" is a sentence the persona already understands | ☐ open |
| — | **Reconciliation idea** (rated the highest-leverage idea of the session): "test this model against numbers I already trust" — Query questions with expected answers. The persona's real correctness method, productized. Grows into the benchmark set the monitoring team would consume | ☐ open — scope + phase undecided |
| A4 | Parameter preview = control + live recompute; bundled with queue 4d (make parameters referenceable) | ☐ open — rec: with 4d |
| ⚠️ gap | **Query must answer trapped models honestly** — the real product does per-grain query splitting; our `buildModelMerge` is a flat merge, so on a trap Query's answer is wrong for the same reason the sheet is. C1's "Preview with a question" route only works if Query computes per grain (or the demo questions are scripted correct). Surfaced 2026-08-20 | ☐ open — prerequisite for C1 on trap shapes |

---

## Cross-surface

**The shape taxonomy (14 shapes)** — one list drives four things: the demo dataset, the C1
classifier, the sheet's states, and the capability matrix. Table shapes: single table · M:1 star
· 1:many fan-out · fan trap · chasm trap · dual join paths · outer join · non-equi. Value shapes:
row-level · simple aggregate · question-defined · parameterized. Question-dependent: model filter
· progressive/join-rule/RLS. Verdicts per shape are in the session summary and
`jurisdiction-decisions.html`.

| Item | What | Call |
|---|---|---|
| A1 | Capability matrix into PRD, **co-authored with the other PM** (their explicit offer). Also fixes PRD §4's overstated "parity with the current product" claim (real product: multi-condition + non-equi joins, join rule, aliasing, Attribution Dimension) | ☐ open — rec: now, docs |
| #8 (existing queue) | "One dataset" gets a sharper job: a **scenario library** that can produce shapes 1–7 on demand — needs a detail table, a second fact table, a second date relationship, a budget/actuals pair. All via `mockData.ts` | ☐ open — rec: MVP, paired with C1/C2 |

---

## Strategy notes from the session (context, not queue items)

- **Ownership fact (recorded in PRD/DESIGN):** monitoring/evals, AI readiness, and context
  gathering are other teams'. Every one of their loops terminates in an edit to a model — our
  surface. The seams are undefined; whoever defines the contracts holds the leverage.
- **The model artifact question** is the biggest structural one: what does a model serialize to?
  Every serious competitor keeps a diffable code/YAML artifact under the UI; OSI (ThoughtSpot is
  a signatory) is standardizing the schema. FOUNDATION's own codebase analogy points the same way.
- **Persona:** the "visual analytics engineer" (dbt's own taxonomy). Job to be done: *"stand
  behind the numbers with the least time spent."* Their correctness method is reconciliation
  against trusted numbers — which is what the Query reconciliation idea productizes.
- **Roadmap read (evidence-ranked, within our scope):** model artifact/contract › correctness
  layer (C1/C2/A2) › Query→benchmark handoff › receiving surfaces for the three teams' outputs ›
  caching-for-cost › external-data-becomes-a-table › multi-source (weakest evidence).
- **Evidence one-liner for the sheet's defense:** the flat grid is the right default (the safe
  subset "covers the first hour of most modeling sessions" — the PM's own words); the changes
  above are about its edges, not its existence.

---

## The open calls, in one list

1. Ratify the frame: workbench / test bench, one creation home, tiered feedback
2. R1 · C1 · C2 · C3a · C4 · A2 · A3-message · A1 · #8-scenario-library — rec'd MVP/now
3. C3b · C5 · A3-capability · A4 — rec'd Later
4. Running totals: refuse-and-route vs render-with-declared-assumption
5. Retire the preview+tabs concept (follows from 1)
6. Reconciliation feature: scope and phase
7. Pre-existing, sharpened this session: #9, #10 (now load-bearing), phase reorder, the model
   artifact question

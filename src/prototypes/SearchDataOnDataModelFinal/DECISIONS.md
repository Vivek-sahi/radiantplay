# Decision log

Shared file — both of us append. `PRODUCT.md` says what we're building,
`BUILD.md` says how it behaves today, this says **why it is that way**.

Newest first. One entry per decision: what was decided, and the reasoning that
would otherwise be lost. When a decision is reversed, add a new entry rather
than editing the old one — the reversal is the interesting part.

---

## 2026-09-30

**The project is Data Studio Phase 1.** Not a new product. The Data Studio
vision prototype was the argument to stakeholders; what ships is its features,
phase by phase, into the existing Data Workspace. All earlier Data Studio work
(`DataStudioMVP`, `DataStudioV2`) is exploratory history. — *Vivek*

**Promotion, draft state and save are three separate things.** Promotion is the
workflow for keeping a filter or formula that was made while testing, on the
hypothesis that some are scaffolding and some are keepers. The draft state is
the editing session — a browser session, not version history. Save commits the
model. Conflating them is the most likely source of confusion in this build. —
*Vivek*

## 2026-09-29

**The data panel follows Komal's direction; the canvas follows ours.** The two
surfaces hold different content, so they don't have to look identical. Section
headers in the data panel use `content-label`, heavier than the lighter
direction set for the canvas and sheet on 28 Sep. — *Vivek*

**Icons come from the Radiant registry, not local wrappers.** Registry glyphs
inherit colour on a clean grid; the Figma-exported wrappers baked in
`fill="#1D232F"`, so they would not theme or grey out. The exception is where
the registry has no equivalent at all — the left-pane toggle, sort variants,
text wrapping — which stay hand-drawn and go on the DS-additions list. —
*Vivek*

**Z-index values come from the DS scale.** Canvas pills 20, preview panel 30,
data browser 40 — which are exactly `--z-index-sticky`, `--z-index-overlay`
and `--z-index-modal`. Use the literals, because `--z-index-modal` is
overridden to 10000 inside some prototype subtrees. — *Vivek*

## 2026-09-28

**Type runs one weight lighter than instinct.** Established on the table cards
(name went 16px semibold to 14px medium) and applied across menus, modals and
panel titles. Supported by the DS: Radiant's own Modal stylesheet uses light
375 for body text in half its weight rules, so the heavier values were the
drift. Letter-spacing was dropped entirely — Radiant defines no tracking
tokens, so those values were Figma export artifacts. — *Vivek*

**The destructive action is last in every menu.** Filter menus, the table card
menu, the join badge menu. — *Vivek*

## 2026-09-25

**The needs-refresh banner is gone.** Once the preview scope is an explicit
choice, a content change inside that scope should just re-query. The
explicitness is about *which object* you're previewing — having chosen it, the
rows should track it rather than parking behind a warning. — *Vivek*

**The formula bar speaks the ThoughtSpot formula language, not Excel.** The
product's own spreadsheet EA is TS-native and its docs explicitly reject Excel
syntax. Excel-only functions (VLOOKUP, SUMIF, LEFT/MID) were dropped rather
than translated. — *Vivek*

**Labels follow DS sentence case.** "Save model", "Promote filter to model".
The terminology list protects "Data Model" as a feature name but not bare
"model". — *Vivek*

**The fx bar's add-to-model checkbox was removed.** It had been kept on 24 Sep
on the reasoning that there was nowhere else for it; user testing overruled —
people found it confusing. Formulas now promote from the column menu or the
save review. — *Vivek*

**Eye icons are the only preview trigger.** A card click highlights but never
changes the previewed data. Clicking canvas background does nothing to the
preview at all — it was breaking the flow. — *Vivek*

**Filter and formula creation is model-scope only.** At table or join scope the
controls grey out with "Allowed in model preview". — *Vivek*

**A filter's membership and its visibility are separate states.** Grey funnel
means applied to the preview; blue means in the model. "Remove from model"
changes membership and leaves the filter applied; "Delete filter" removes it
everywhere. An earlier hide/show state was built and then cut — a hidden filter
with no funnel and no dock row had nowhere to live. — *Vivek*

**Only the settled default of each option group stays on the Settings menu.**
The alternatives remain fully built and are restored by re-adding a menu row —
nothing was deleted. — *Vivek*

**Creation from preview defaults to draft-then-promote**, not direct-to-model.
— *Vivek*

## 2026-09-24

**The scope you're previewing is the scope you're creating in.** Grid-born
filters and formulas write to the model directly, with no staging layer. Market
scan found no player makes the modeling grid view-only, and none allows inline
cell editing — Power BI refuses it by design. Research in
`grid-as-workbench.html`. — *Vivek*

**The preview panel opens to half the canvas height**, so at least ten rows are
visible. — *Vivek*

## 2026-09-23

**Preview interaction settled on explicit selection.** Three options were built
and compared for stakeholder buy-in; the eye-icon direction won on 25 Sep. The
unpicked options stay in the code. — *Vivek*

---

## Komal's entries

Reasoning behind her changes has been living in the Change log tab of the
design decisions doc, outside this repo. Moving forward it belongs here so
Phase 1's rationale sits in one place.

## 2026-09-28

**Data browser CTAs moved to the panel header.** "Add to model" and "Cancel"
sit top right rather than in a footer. — *Komal*

**Count badges removed from Model inventory section titles**, and "Add data"
became a primary button. — *Komal*

**Save model is disabled until the model has at least one table.** — *Komal*

**The Query tab talks to the model being built** — its column list is the
model's own columns, sorted into Measures, Attributes and Date, plus formulas
and parameters. — *Komal*

**A Query answer freezes when the model changes**, with a banner and a Re-run
button, rather than silently updating. Note this is the opposite of the
preview's rule above; the two differ because an answer is a built artifact and
a preview is a live scope. Worth revisiting if they start to feel
inconsistent. — *Komal*

**Query empty states use Radiant's standard empty state** with the muted
illustration: "Add a table first", "Join all tables first", "Test your
model". — *Komal*

# Data Studio Phase 1 — testing while you build

This folder is the Phase 1 build. `DECISIONS.md` is the shared log of what we
decided and why.

## Why this exists

A data analyst's job in ThoughtSpot is spread across separate tools — Data
Workspace, modeling, Analyst Studio. Each does its part, none of them holds the
whole journey, and the analyst carries the context between them.

The Data Studio work explored what an end-to-end journey could look like. It
produced a vision prototype, and stakeholders backed it.

**We are not shipping a product called Data Studio.** The vision prototype was
the argument, not the thing being built. What ships is the vision's features,
phase by phase, into the Data Workspace that already exists.

## What Phase 1 is

The modeling canvas is where users create models today. They pick tables from
what the connection brought in, choose the columns their use case needs, add
formulas, filters and parameters, describe each column's semantics, and save.

The biggest complaint about that flow: **you cannot test a model while you are
building it.** You build blind, save, leave, test elsewhere, come back.

Phase 1 closes that loop inside the canvas:

- **Spreadsheet** — preview the actual rows behind what you are building.
- **Search data** — ask questions of the model and see how it answers, while it
  is still being built.
- **A draft state** that holds the whole session, so previewing and testing sit
  alongside the existing build actions rather than replacing them.
- **A navigation revamp** of the left panel — model inventory and data browser.

## Three concepts that are easy to confuse

They sound alike and they are not the same thing. Keep them distinct in code,
in copy and in conversation.

**Draft state** — the editing session itself. You open a model, and what you do
is provisional until you save. It is a simple browser session, *not* version
history: no named versions, no restore points, no history to browse.

**Promotion** — the workflow for keeping something you made while testing. The
hypothesis behind it: a filter or formula authored in the spreadsheet is
sometimes only scaffolding for a test, and sometimes worth keeping in the model.
Promotion is how the keeper gets into the model. It is per artifact, and it is
independent of both the draft state and saving.

**Save** — committing the model.

The short version: *promotion decides what belongs in the model; save commits
the model; the draft state is the session both happen inside.*

## What Phase 1 is not

Deliberately out of scope, and part of the vision rather than this phase:

- Multi-source
- Data prep
- SQL
- Python
- Monitoring

If it is not described above, it is not in Phase 1. Future phases add to this
folder rather than starting somewhere new.

## Who builds what

Current split, not a fixed rule — it changes as the work moves. Its only job is
keeping two people off the same lines:

- **Canvas and spreadsheet** — Vivek
- **Left panel and Query** — Komal

`_datamodel/` (canvas pieces) and `_agentic/` (the SpotterModel panel) are
imported by other prototypes too, so changes there must be additive props
rather than changed behaviour.

## Open

- **The draft state isn't built.** It's defined above; nothing implements it.
- The formula function list was written from memory of the TS formula
  reference — verify `unique_count` and `cumulative_sum` against the product's
  formula assist before demoing.
- Radiant additions to request: the four sort glyphs, a text-wrap icon, a
  panel-toggle icon, brand tint tokens, upward-cast shadows, a slot for
  10/11px text. Full list in `radiant-compliance-audit.html`.
- For the product build: portal `RdModal` to body, and fix Tooltip to show on
  `:focus-visible` only.

## For developers

There is no Figma file and no separate handoff document. **This repo is the
handoff** — so it matters which parts are the specification and which are
prototype scaffolding.

**Treat as specification:** `DECISIONS.md`, the behaviour it describes, and the
React components under `components/` and `_datamodel/`.

**Treat as scaffolding — rebuild, don't port:** `init-dme.js`. It is 2,137
lines of `@ts-nocheck` JavaScript that predates the React layer: direct DOM
manipulation, event listeners bound by element id, and roughly 25 functions and
pieces of state hung on `window._*` that the components call into. It drives
canvas dragging, tab switching, join create/remove, model state and demo data.
*What it does* is the intended behaviour. *How it does it* is an artifact of
the prototype's history and belongs in React state in a real build.

Also not product intent: the demo data, and the design-system exceptions listed
in `radiant-compliance-audit.html` — that file separates deliberate deviations
from debt, and names what Radiant is missing.

// UI explorations of AgentDB. Phase 1 is the baseline every other one is compared with.
// To add one: give it an id and a label here, then branch on `store.exploration` in the screens it changes.

import type { DdlOption } from './store';
import { madeOf, type AgentTable } from './data/tables';

export type Exploration = { id: string; label: string; note: string };

/** True for every exploration that carries the 16 Dec review changes. */
export const hasReview = (exploration: string): boolean => exploration !== 'phase1';

/**
 * True for the explorations that carry the fixes from the blind test, round 1 (usability/round-1.md).
 * Exploration 1 is what was tested, so it stays as it was; only Exploration 2 has the fixes.
 */
export const hasFixes = (exploration: string): boolean => ['x2', 'x3', 'x4', 'x5', 'x6', 'x7', 'x8', 'x9', 'x10', 'x11', 'x12'].includes(exploration);

/**
 * True for the explorations that carry the fixes from the blind test, round 2 (usability/round-2.md).
 * Exploration 2 is what was tested, so it stays as it was; only Exploration 3 has these fixes.
 * Everything behind hasFixes() shows in Exploration 3 too. Exploration 4 carries all of it.
 */
export const hasRound2 = (exploration: string): boolean => ['x3', 'x4', 'x5', 'x6', 'x7', 'x8', 'x9', 'x10', 'x11', 'x12'].includes(exploration);

/**
 * Exploration 4 (designer's rulings, 16 Dec): each table says how it was made, in a Type column next
 * to Source, and that decides Load data. CSV uploads and Iceberg tables have none. A table an agent
 * made over MCP leads with asking the agent. Table DDL tables keep the curl steps.
 */
export const hasTypes = (exploration: string): boolean => ['x4', 'x5', 'x6', 'x7', 'x8', 'x9', 'x10', 'x11', 'x12'].includes(exploration);

/**
 * Exploration 5 (designer's rulings, 17 Dec), carried into 6. Drop keeps the product's dependency
 * management. Add a column lives in AgentDB properties and Table DDL, not the Columns grid, which is
 * the logical table view. A change is marked where it shows, with a toast; a toast links to it only
 * when it is out of sight. Semantic search is unavailable on two sample tables only, a scenario to
 * show, so the other sample tables are under 1 million rows. Actions are Radiant Buttons; links only go somewhere.
 */
export const hasSystem = (exploration: string): boolean => ['x5', 'x6', 'x7', 'x8', 'x9', 'x10', 'x11', 'x12'].includes(exploration);

/**
 * Exploration 6: one Columns grid. The grid carries the SQL type, semantic search and Add a column.
 * AgentDB properties stays for how the table was made and its DDL (designer's ruling, 17 Dec).
 */
export const hasOneGrid = (exploration: string): boolean => ['x6', 'x7', 'x8', 'x9', 'x10', 'x11', 'x12'].includes(exploration);

/**
 * Exploration 7, "Unified" (designer's rulings, 18 Dec): no AgentDB page. Data objects (Tables) lists
 * every table, pointers and data ThoughtSpot holds alike, with where its rows live. One + menu on
 * Data workspace brings data in or builds. A Storage page holds what ThoughtSpot stores. Each kind
 * of table offers only what applies to it. Carries everything in Exploration 6.
 */
export const hasUnified = (exploration: string): boolean => ['x7', 'x8', 'x9', 'x10', 'x11', 'x12'].includes(exploration);

/**
 * Exploration 8, Unified option B (designer's ask, 18 Dec): Unified with no AgentDB properties tab.
 * What the tab held moves: semantic search to Columns, loads and size to Storage, View DDL and
 * Load data to the table's "…" menu, and an Iceberg table's source to a line under its name.
 */
export const hasNoPropsTab = (exploration: string): boolean => ['x8', 'x9', 'x10'].includes(exploration);

/**
 * Core rule for every exploration (designer's ruling 18 Dec, made core 22 Dec): only pipeline tables
 * have DDL (View DDL, Alter table, Add a column or an index). A CSV table's structure comes with its file;
 * an Iceberg table's is owned by its catalog. Phase 1 stays the PM's design, unchanged.
 */
export const showsDdl = (made: string, exploration: string): boolean => exploration === 'phase1' || made === 'ddl' || made === 'mcp';

/**
 * Exploration 9, Unified option C (designer's ask, 18 Dec): a table opened from Storage shows its
 * data, not the logical table: loads, actions for its type, load details and DDL for a pipeline
 * table, and a way to the logical table.
 */
export const hasDataView = (exploration: string): boolean => exploration === 'x9' || exploration === 'x10';

/**
 * Exploration 10, Unified option C v2: option C with the fixes from the blind test, round 3
 * (usability/round-3.md): ThoughtSpot, never AgentDB, in the words; where data goes is said when it
 * is added; a create-table flow for ETL tools with a per-tool handoff; one line of table facts on the
 * table page; Iceberg removal without SQL; numbers that add up; one semantic search rule; a file
 * picker for loading a CSV into a table; clear Storage totals; craft fixes.
 */
export const hasV2 = (exploration: string): boolean => ['x10', 'x11', 'x12'].includes(exploration);

/**
 * Exploration 12, Unified A + Add data (round 4 test arm): Exploration 11 plus a visible "Add data"
 * button at the top of Data objects, opening the same menu as the + beside "Data workspace".
 */
export const hasAddButton = (exploration: string): boolean => exploration === 'x12';

/** The newest exploration: what shows on load, and where a state that only explorations design opens. */
export const LATEST = 'x10';

export const EXPLORATIONS: Exploration[] = [
  { id: 'phase1', label: 'Phase 1: PM design', note: 'The PM’s v7 design (11 Dec 2026), rebuilt in Radiant. Nothing changed.' },
  {
    id: 'x1',
    label: 'Exploration 1: Tables list and MCP',
    note: 'Vivek’s review, 16 Dec. Tables: no range picker, source logos, a Semantic search column, a row menu. A table opens inside AgentDB with a way back. Use via MCP: no Try section, a documentation link. The AgentDB page has a “not turned on” state and a “no tables yet” state (see States). Creating a table with DDL opens Load data for it. This is the design the blind test, round 1, was run on.',
  },
  {
    id: 'x2',
    label: 'Exploration 2: fixes from blind test, round 1',
    note: 'The design the blind test, round 2, was run on. Everything in Exploration 1, plus the fixes for usability/round-1.md. Messages after an action always show at the foot of the window, and the new or changed table is scrolled to and marked. Stop query has a label, a confirm step and a running time. Failed loads and queries open details with the reason, the time and what to try. A blocked drop lists every model and says what to do next. Menus open on any click and are never cut off; the table page menu can add a column or drop. The page says what AgentDB holds, Iceberg rows read “External”, and Connect Iceberg is in the header. Semantic search reads On, Off or Unavailable in the list, with the reason on hover, and says where it takes effect. Use via MCP is now Load via MCP; dialogs that only explain say so in their first line. Table DDL starts from the table: the header button creates, and each table’s menu adds a column, adds an index or drops. Exact times in Queries and Loads. One logo treatment, one status style, one filter style.',
  },
  {
    id: 'x3',
    label: 'Exploration 3: fixes from blind test, round 2',
    note: 'Everything in Exploration 2, plus the fixes for usability/round-2.md. A statement that drops a table or a column warns in yellow and its Run button is red. Connect Iceberg opens the Iceberg form directly, and ends in AgentDB with every new table marked. Columns keep their widths in every list when rows are added, sorted, filtered or change status. A row is marked while its menu is open. Every dialog has the same title bar, spacing and footer, and Close closes the ones that change nothing. A failed load says whether a later load of the same table completed. Semantic search reads On, Off or Unavailable with one icon style, and its reason shows on hover and on keyboard focus. Load data and Load via MCP say on hover that they open instructions. Smaller craft fixes on the table page, the query profile, Loads and the empty states.',
  },
  {
    id: 'x4',
    label: 'Exploration 4: Load data by table type',
    note: 'Everything in Exploration 3. Each table says how it was made, in a Type column next to Source: Table DDL, MCP, CSV upload or Iceberg. Source stays the label for where the data comes from. Type decides Load data: a CSV upload has none, because a CSV always makes a new table (a new file means a new upload under a new name), and Iceberg has none, as before. A table an agent made over MCP opens Load data on asking that agent, with the curl steps after. A Table DDL table keeps the curl steps.',
  },
  {
    id: 'x5',
    label: 'Exploration 5: AgentDB properties with DDL',
    note: 'Everything in Exploration 4. AgentDB properties is the AgentDB view of a table: its columns with SQL type and semantic search, Add a column, and the DDL with Copy and Alter table, for changes only DDL can make. The Columns grid is the logical table view and loses Add a column. Drop keeps the product’s dependency management. A change is marked where it shows, with a toast; the toast links to it only when it is out of sight. Copy says where to paste. Semantic search is unavailable on two sample tables only (app_events and web_sessions, over 1 million rows), so the other sample tables are smaller here. Actions that do something are Radiant Buttons (Load data, View details, See why, Clear, Done); links only go somewhere.',
  },
  {
    id: 'x6',
    label: 'Exploration 6: one Columns grid',
    note: 'Everything in Exploration 5, but the columns live in one place: the Columns grid carries what AgentDB adds, the SQL type, semantic search per column (an On or Off dropdown) and Add a column. AgentDB properties stays, for how the table was made and its DDL with Alter table.',
  },
  {
    id: 'x7',
    label: 'Exploration 7: Unified, option A',
    note: 'Everything in Exploration 6, with no AgentDB page. Data objects (Tables) lists every table: warehouse and Iceberg tables, which only point at data elsewhere, and the tables ThoughtSpot holds (CSV uploads, pipeline tables). A Data lives in column says which. One + menu on Data workspace brings data in or builds. Each kind of table offers only what applies to it: a CSV table loads again by appending or replacing rows and has no Empty; a pipeline table loads from its pipeline, can be emptied, and changes structure with DDL; a pointer changes at its source. A Storage page, after Connections, holds what ThoughtSpot stores: its tables, cached models, queries and loads. AgentDB tables (CSV, pipeline, Iceberg) have an AgentDB properties tab, by type.',
  },
  {
    id: 'x8',
    label: 'Exploration 8: Unified, option B',
    note: 'Everything in Unified option A, but no AgentDB properties tab. Semantic search is in the Columns grid; loads, size, history, DDL and load details are on the Storage page. The table "…" menu is the product\'s own (Share, Add to Collection, TML), plus Upload CSV and Delete on a CSV table, Alter and Drop on a pipeline table. No Data Cache in the nav; Storage\'s cached models tab is Models.',
  },
  {
    id: 'x9',
    label: 'Exploration 9: Unified, option C',
    note: 'Everything in Unified option B, but a table opened from the Storage page shows its data, not the logical table: its loads or uploads, the actions for its type, and for a pipeline table the load details and DDL. A button opens the logical table.',
  },
  {
    id: 'x10',
    label: 'Exploration 10: Unified, option C v2',
    note: 'Unified option C with the fixes from the blind test, round 3. The words say ThoughtSpot, never AgentDB. Uploading a CSV and loading from ETL tools say up front that the table is stored in ThoughtSpot. "Load data from ETL tools" creates a table for your ETL tool, then offers the load details per tool (Fivetran, placeholder; Script). A stored table says its rows and when it was updated under its name, with a link to Storage. Removing an Iceberg table is a plain confirm, no SQL. The sample numbers add up. Semantic search follows one rule everywhere and is explained on its column. Loading a CSV into a table has a file picker. Storage counts and sizes only what ThoughtSpot stores, with model caches as their own figure. Loads say Added or Replaced for CSV. A table in Storage links to its load history. Craft fixes on the table page and the Data objects list.',
  },
  {
    id: 'x11',
    label: 'Exploration 11: Unified A, fixed',
    note: 'Round 4 test arm. Unified option A (with its AgentDB properties tab) carrying every fix from option C v2: ThoughtSpot, never AgentDB, in the words; add flows say the table is stored in ThoughtSpot; the ETL create flow with per-tool load details (Fivetran coming; Script); numbers that add up; no Source label in dialogs; one semantic search rule; a file picker for loading a CSV into a table; clear Storage totals; Added or Replaced on loads; craft fixes. A stored table says its rows and when it was updated, with a link to its loads.',
  },
  {
    id: 'x12',
    label: 'Exploration 12: Unified A + Add data',
    note: 'Round 4 test arm. Exploration 11 plus a visible "Add data" button at the top of Data objects that opens the same menu as the + beside "Data workspace".',
  },
];

/**
 * Table DDL: how the dialog offers a statement to start from. Phase 1 and Exploration 1 show the
 * PM's four links under the box. From Exploration 2 on it starts from the table ("D", after
 * DBeaver): the dialog only creates, and Add a column, Add an index and Drop table open from a
 * table's own menu with its name filled in. Decided 16 Dec: options A, B and C were rejected and are
 * removed. Their captures stay in ~/agentdb-data-store/research/ddl-templates/options as the record.
 */
export const ddlOptionOf = (s: { exploration: string }): DdlOption => (hasFixes(s.exploration) ? 'd' : 'links');

/** Whether a table offers Load data. Iceberg never; from Exploration 4, a CSV upload neither. */
export const canLoad = (t: AgentTable, exploration: string): boolean => !t.iceberg && !t.warehouse && !(hasTypes(exploration) && madeOf(t) === 'csv');

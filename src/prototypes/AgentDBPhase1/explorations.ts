// UI explorations of AgentDB. Phase 1 is the baseline every other one is compared with.
// To add one: give it an id and a label here, then branch on `store.exploration` in the screens it changes.

import type { DdlOption } from './store';

export type Exploration = { id: string; label: string; note: string };

/** True for every exploration that carries the 16 Dec review changes. */
export const hasReview = (exploration: string): boolean => exploration !== 'phase1';

/**
 * True for the explorations that carry the fixes from the blind test, round 1 (usability/round-1.md).
 * Exploration 1 is what was tested, so it stays as it was; only Exploration 2 has the fixes.
 */
export const hasFixes = (exploration: string): boolean => exploration === 'x2' || exploration === 'x3';

/**
 * True for the explorations that carry the fixes from the blind test, round 2 (usability/round-2.md).
 * Exploration 2 is what was tested, so it stays as it was; only Exploration 3 has these fixes.
 * Everything behind hasFixes() shows in Exploration 3 too.
 */
export const hasRound2 = (exploration: string): boolean => exploration === 'x3';

/** The newest exploration: what shows on load, and where a state that only explorations design opens. */
export const LATEST = 'x3';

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
];

/**
 * Table DDL: how the dialog offers a statement to start from. Phase 1 and Exploration 1 show the
 * PM's four links under the box. From Exploration 2 on it starts from the table ("D", after
 * DBeaver): the dialog only creates, and Add a column, Add an index and Drop table open from a
 * table's own menu with its name filled in. Decided 16 Dec: options A, B and C were rejected and are
 * removed. Their captures stay in ~/agentdb-data-store/research/ddl-templates/options as the record.
 */
export const ddlOptionOf = (s: { exploration: string }): DdlOption => (hasFixes(s.exploration) ? 'd' : 'links');

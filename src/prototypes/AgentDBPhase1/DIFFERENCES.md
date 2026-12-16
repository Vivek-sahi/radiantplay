# AgentDB Phase 1: where it differs from the PM's v7

16 Dec 2026. Phase 1 is a faithful rebuild of the PM prototype (v7, 11 Dec) in Radiant. This lists every place it is not identical, and why. Spec: `~/agentdb-data-store/2026-12-16-agentdb-phase-1-spec.md`.

## Added on purpose (not product UI)

- **Prototype controls**, bottom centre. Jumps to the 26 screens and other states, switches explorations, resets sample data.

## Visual language

- v7 is a hand-rolled dark page on pure black. Phase 1 uses Radiant components and tokens, in light and dark.
- Sources on the Connections page show a letter tile on Radiant accent colours. Radiant has no teal, so the fifth tint is grey.

## Wording

- A running query's status reads "In progress" and the filter says "Running", as in v7.
- Casing only, from the Radiant check of 16 Dec: grid headings on the table page and AgentDB properties are sentence case, not capitals ("Column name", "Data type"), as are Attribute and Measure, "No rows to show", "CSV data upload", "Description (optional)" and "Bottleneck". No other wording differs.

## Behaviour

| Area | v7 | Phase 1 | Why |
|---|---|---|---|
| Table DDL | Keeps everything after a column's type (DEFAULT, COMMENT) | Keeps only NOT NULL | The column model here has no field for it |
| Table DDL | Records the last statement and who ran it | Not recorded | No screen shows it |
| Table DDL | Clears the Tables search after Run | Does not | Search is local to the Tables tab |
| Table DDL | Source is a free-text field with suggestions | Same, as a Radiant text field with a native suggestion list | Radiant's Select cannot take typed values |
| Table DDL | Dialog is 860px wide | 788px | Nearest Radiant modal size |
| Table page | Column type and aggregation edits stay on the table | Lost on leaving the table page | Kept as local state |
| Table page | Additive toggle is static | A Radiant Toggle that follows column type | Nearest component |
| Table page | TML has a submenu arrow | Arrow shown as the item's shortcut | Radiant's menu has no submenu |
| Semantic search | Limit messages have a bold first sentence | Radiant Alert, plain text | Nearest component |
| Create connection, Load CSV | Title on top; progress bar and Cancel, Back, Next at the foot | The same: Cancel on the left as a link, Back and Next on the right, the progress bar above them. The buttons stop 80px short of the right edge | Radiant Play's feedback button floats in the bottom right corner while the dev server runs and would cover Next |
| Create connection | A selected source tile is filled blue | Radiant Card's selected border | Nearest component |
| Load CSV | Enter submits the whole form | Enter submits only from the file name field | |
| Connections | Ids are strings | Ids are numbers | Store contract |
| Connections | Catalog type hint sits under the field | Beside the label | How Radiant's Select places helper text |
| Connections | Search fields focus on open | Only Name on step 2 | Not ported |
| Queries, Loads | Filters, sort and page persist for the session | Reset on leaving the tab | Kept as local state |
| Queries | Query view shows status in the dialog header | On the first line of the body | Radiant's Modal title is text only |
| Queries | Stop is a bare square icon | The same square inside a Radiant icon button | Radiant has no stop icon |
| Queries | Confirm cancel is a warning-coloured button | A secondary button | Radiant has no warning button |
| Queries | Query profile rule: amber-edged bar, the seconds in bold, a Change button | Radiant warning Alert, plain text, Change as its link | Nearest component |
| Query profile | Legend shows the dependency line dashed | Radiant Legend: a solid amber line | Legend has one line style |
| Query profile | Stat tiles are grey, no border | Radiant Card: bordered, on the base surface | Nearest component |
| Use via MCP | Address in a code box | A read-only Radiant text field, monospaced; it selects on focus | Nearest component |
| Everywhere | Hover hints are the browser's own | Radiant Tooltip | Radiant component exists |
| Queries, Loads | Custom pager | Same labels, built from Radiant buttons | Radiant's Pagination words it differently |
| Renames and drops | Also rewrite the active table filters | Store data follows; open filters do not | Filters are local |

## Load CSV follows the live product

Load CSV is the flow the product team reuses unchanged, so since 16 Dec it is matched to six screenshots of Upload CSV as it is in ThoughtSpot today (`~/agentdb-data-store/research/upload-csv-current-product/`), in Phase 1 and in the explorations alike. Where v7 and the product differ, the product wins. What that changed here:

- It covers the whole window. No global header, no left nav.
- Step 1: a large dashed drop zone inside a card, with the file mark, "Drag a file into this window or", "Click here to upload a file" and the 50 MB line. After a file is picked: a CSV mark, the file name, "Click here to upload a different file". The guidance sits in a panel on the right. The three questions sit below the card.
- Step 2: the data types are named and ordered as the product's menu: TRUE/FALSE, INTEGER, LARGE INTEGER, DECIMAL, TEXT, DATE, DATE_TIME, under the heading "Select type". v7 called the first one BOOLEAN.
- While the file is read (after Next on step 1) and while it uploads (after Next on step 2), the screen dims and shows three dots with "Uploading your CSV file. This can take a few minutes." Next keeps its label; it used to read "Uploading…".

What is still not the product's, and why:

| Product | Here | Why |
|---|---|---|
| A grey sheet icon with a plus; a blue CSV file icon | A plain tile with Radiant's plus icon; the same tile outlined in blue with "CSV" in it | Radiant's icons stop at 18px and there is no CSV icon |
| Data type is a borderless dropdown that fills the cell | Radiant Select, small, with its border | Select has no borderless style |
| Lines between the three columns of the review table | Row lines only | How Radiant's Table draws |
| Column names as they are in the file (CUSTOMER_KEY) | Lower case (customer_key) | Kept from v7: the name becomes the AgentDB column name |
| The data type menu shows all seven types | Six show; the seventh needs a scroll | Radiant's Select menu is 280px tall at most |
| Next and Back sit 20px from the right edge | 80px | The feedback button, as above |
| Nothing under the questions | A small line: "Prototype only. No file at hand? Use a sample file" | Reviewers need a way through without a file |

## Not built

- **Data objects list.** v7 has it as the way into a table. Here tables open from AgentDB, a connection page or Loads. The nav item shows a placeholder.
- **Non-Iceberg source tiles and connection pages.** v7 does not build them either; both toast that they are not part of the prototype.
- **Joins and Data samples tabs.** v7 shows a line saying they are as in ThoughtSpot today. Same here.

## Reuse: what was not available

The spec asked for the nine reuse screens to come from product templates. Radiant Play has none for the Data workspace table page, Connections, create connection or Upload CSV. All were built from Radiant components. The two full-window flows (create connection, Load CSV) share one frame, `components/flow/`: a title bar and a footer laid out from Radiant's Typography, Link and Button. Radiant's WizardHeader was tried in the Radiant check, but it puts the progress bar and buttons at the top, and the product and the PM's notes have them at the foot.

What is still custom, and why, is listed file by file in `RADIANT-CHECK.md`.

## Not checked by eye

- Dropping a real CSV file on the window. Picking one was checked (a five-column file: the types came out as LARGE INTEGER, TEXT, DATE, DECIMAL and TRUE/FALSE).
- The Iceberg and no-text-column states of semantic search.
- Every screen in dark mode. The dark scan reports zero findings; three screens were looked at, none since the Radiant check of 16 Dec. The rebuilt Load CSV and the create connection footer have not been looked at in dark.

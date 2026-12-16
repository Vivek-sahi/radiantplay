# Radiant check: AgentDB Phase 1

16 Dec 2026. Checked one component file at a time, against `src/components`.

## Verdict

The prototype was already mostly Radiant: of 178 UI elements, 134 were Radiant components before this check. The flag was fair for a visible minority. Both full-page flows (create connection, Load CSV) had a hand-built header, progress bar and button row; the KPI and stat tiles, the source tiles, the legend, the Query profile banner, the MCP address box, hover hints and the control panel rows were custom markup too. 24 of those are now Radiant components. 20 elements stay custom, each because Radiant has nothing that does the job; all of them use tokens only. The dark scan reports zero findings, there is no hex, rgb or raw font size anywhere, and the build passes.

| | Count |
|---|---|
| Elements checked | 178 |
| Already Radiant | 134 |
| Replaced with Radiant in this check | 24 |
| Left custom | 20 |

**Changed after this check, later on 16 Dec.** The counts above are from the check itself. Since then: the two full-window flows moved their title, progress bar and buttons out of WizardHeader into a shared frame with a footer (the product and the PM's notes have them at the foot); Load CSV was rebuilt to match the live product, which replaced FileUploader with a custom drop zone; and the exploration gained two states of the AgentDB page. The tables below are up to date. Net effect: three more custom elements (the flow footer's progress bar, the drop zone, the file mark), all tokens only.

"Radiant" below means a component imported from `@/components`. "Radiant pieces" means the element is laid out by the prototype but every visible part is a Radiant component.

## index.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Placeholder for pages not built | Radiant | NoData | None | |
| Toast | Radiant | Toast | None | |

## components/Shell.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Top bar and Data workspace nav | Radiant | AppShell (GlobalHeader, AppSidebar) | None | |

## components/AgentDBPage.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Title and description | Radiant | PageHeader | None | |
| Use via MCP, Load CSV, Table DDL | Radiant | PageHeader actions (Button) | None | |
| Tables, Queries, Loads tabs | Radiant | Tabs | None | |
| "Not turned on" state (exploration) | Radiant | NoData, Illustration, Link | Added after the check | |

## components/bits.tsx (shared pieces)

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Label over value (Fact) | Radiant pieces | Typography | None | |
| Copy button on code | Radiant | Button | None | |
| Hover reason on a status | Was custom (browser tooltip) | Tooltip | Replaced. Added a small `Hint` helper so every hover hint uses Tooltip | |
| Code box (SQL, DDL, load commands) | Custom | None | Left | Radiant has no code block. Tokens only |
| SQL syntax colours | Custom | None | Left | New visual. Uses the accent content tokens |
| Status dot and label | Custom | Chip and Token checked | Left | Chip and Token are for attributes, measures and filters. Neither has success, failure or in progress states |

## components/TablesTab.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Four KPI tiles | Was custom | Card | Replaced. Card gives the border, radius and surface; the prototype sets only padding and the number style | |
| Range picker | Radiant | Select | None | |
| Search tables | Radiant | SearchBar | None | |
| "10 tables" count | Radiant | Typography | None | |
| Tables list | Radiant | Table | None | |
| Table name | Radiant | Link | None | |
| Load data | Radiant | Link | None | |
| More button (review variant) | Radiant | Button, icon only | None | |
| Row menu (review variant) | Radiant | ActionMenu | None | |
| "Not available" reason on hover (review variant) | Was custom (browser tooltip) | Tooltip | Replaced | |
| Exact time on hover over "2 months ago" | Was custom (browser tooltip) | Tooltip | Replaced | |
| Source logo (review variant) | Custom `<img>` | ConnectorLogo checked | Left | ConnectorLogo ships 13 app logos (Salesforce, Slack and so on) and none of the warehouses: Snowflake, Databricks, BigQuery, Redshift, Postgres |
| "No tables yet" state: picture, heading and text (exploration) | Radiant pieces | Illustration, Typography | Added after the check | NoData caps its text at 320px, too narrow for two sentences |
| "No tables yet" state: the four ways to add a table (exploration) | Radiant | Card (interactive), Icon, Typography | Added after the check | |
| Source letter tile, when there is no logo | Custom | ConnectorLogo fallback and Avatar checked | Left | Both are round with a solid fill. This is a small square on an accent tint |

## components/ControlPanel.tsx (prototype only, not product UI)

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Prototype controls button | Radiant | Button | None | |
| Panel title and note | Radiant | Typography | None | |
| Close | Radiant | Button, icon only | None | |
| Screens, States, Explorations | Radiant | Tabs | None | |
| Group headings | Radiant | Typography | None | |
| Screen and state rows | Was custom `<button>` | Menu.Item | Replaced. Number in the icon slot, hint as the description | |
| Exploration rows | Was custom `<button>` | Menu.Item with `active` | Replaced | |
| Reset | Radiant | Button | None | |
| User flow path and its Copy | Radiant pieces | Typography, Button | Added after the check | A path to copy, not a link: a browser will not open a file on this machine from a web page |
| Floating panel | Custom | Popover checked | Left | Popover closes on any outside click. The panel has to stay open while the page behind it changes |

Note: Menu.Item draws its description on the same line as the label, so the panel adds two lines of CSS to stack them.

## components/ddl/McpModal.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Dialog and footer | Radiant | Modal, ModalFooter | None | |
| Done | Radiant | Button | None | |
| Intro and sign-in note | Radiant | Typography | None | |
| MCP server URL label and box | Was custom | TextInput, read only | Replaced. Still monospaced | |
| Copy | Radiant | Button | None | |
| Documentation link (review variant) | Radiant | Link | None | |
| "Try" heading | Radiant | Typography | None | |
| Example prompt boxes | Custom | Card checked | Left | These are quiet, sunken quote blocks. Card is a bordered surface meant for content you act on |

## components/ddl/TableDdlModal.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Dialog and footer | Radiant | Modal, ModalFooter | None | |
| Cancel, Run | Radiant | Button | None | |
| "Statement" label | Was custom | FormControl | Replaced | |
| Statement box with live SQL colouring | Custom | TextArea checked | Left | TextArea cannot show coloured text. The box is a see-through text area over a coloured copy |
| Check line under the box | Radiant | Typography | None | |
| Create, Add column, Add index, Drop | Radiant | Link | None | |
| Source field | Radiant | TextInput | None | |
| Source suggestions | Custom (browser's own list) | Select checked | Left | Select cannot take a typed value. Radiant has no combo box |

### Table DDL: start from the table (decided 16 Dec)

Five ways to start a statement were built to compare. The designer kept one: D, start from the table. A, B and C are removed from the code, with the option switch and `?ddl=`. Phase 1 and Exploration 1 show the PM's four links; Exploration 2 shows D. Files: `ddl/TableDdlModal.tsx`, `ddl/starters.ts`, `ddl/ddl.module.css`. The statement engine (`ddl/ddl.ts`) is unchanged.

| Element | Radiant or custom | Radiant component | Why, if custom |
|---|---|---|---|
| Dialog, footer, Cancel, Run, Statement label, check line, help sentence, Source | Radiant | Modal, ModalFooter, Button, FormControl, Typography, TextInput | |
| Statement box | Custom | None | The accepted coloured box, same approach as before |
| Blank marked in the box (tint and underline), selection colour | Custom | None | Part of the custom box. Brand colour through `color-mix`, tokens only |
| "Tab: next blank" in the box corner | Radiant | Typography | Only its position is custom |
| "Start from an example" | Radiant | Button (tertiary, small) | Placed on the label's row with two lines of CSS: FormControl has no slot beside its label |
| Table line above the statement | Radiant pieces | Icon (`table`), Typography | The sunken strip is custom, tokens only |
| Add a column, Add an index, Drop table in the row menu | Radiant | ActionMenuItem | |

## components/ddl/LoadDataModal.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Dialog and footer | Radiant | Modal, ModalFooter | None | |
| Done | Radiant | Button | None | |
| Five values | Radiant pieces | Typography (Fact) | None | |
| Step headings | Radiant | Typography | None | |
| Footnote | Radiant | Typography | None | |
| "Table is created" note, when opened straight after CREATE TABLE (exploration) | Radiant | Alert (success) | Added after the check | |

The two code boxes are the shared one from bits.tsx.

## components/queries/listBits.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| "Page 1 of 7" | Radiant | Typography | None | |
| Previous, Next | Radiant | Button | None | Pagination exists but shows page numbers or "1 to 15 of 100". It cannot say "Page 1 of 7" with Previous and Next, and the wording is the PM's |
| Tables filter popover | Radiant | Popover | None | |
| Tables filter button | Radiant | Button | None | |
| Search in the filter | Radiant | SearchBar | None | |
| One tick per table | Radiant | Checkbox | None | |
| Clear, Done | Radiant | Link | None | |
| Sortable column heading | Custom `<button>` | Table's `sortable` checked | Left | Table sorts only the rows it is given, so it would sort one page. These lists sort before paging |
| Stop square | Custom drawing | Icon checked | Left | There is no stop icon among the 171. Size now comes from a spacing token |

## components/queries/QueriesTab.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Query profile rule above the list | Was custom banner | Alert (warning, with its link) | Replaced. Allowed to run the page width so the sentence is not cut | |
| Search | Radiant | SearchBar | None | |
| Status, Time taken, Time range | Radiant | Select | None | |
| Queries list | Radiant | Table | None | |
| Statement | Radiant | Link | None | |
| Exact time on hover | Was custom (browser tooltip) | Tooltip | Replaced | |
| Cancel query, Confirm cancel | Radiant | Button | None | |
| Query profile | Radiant | Link | None | |

## components/queries/LoadsTab.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Status, Time range | Radiant | Select | None | |
| Loads list | Radiant | Table | None | |
| Table name | Radiant | Link | None | |
| Exact time on hover | Was custom (browser tooltip) | Tooltip | Replaced | |

## components/queries/ProfilePage.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Back to Queries | Radiant | Link | None | |
| Title | Radiant | Typography | None | |
| SQL statement open and close | Radiant | Button | None | Accordion would also fit, but its header is taller than this page allows |
| Five stat tiles | Was custom | Card | Replaced | |
| Legend | Was custom | Legend (one for lines, one for squares) | Replaced | |
| Operator details heading and name | Radiant | Typography | None | |
| Close operator details | Radiant | Button, icon only | None | |
| "No longer listed" state | Radiant | NoData | None | |
| Operator graph and its arrows | Custom | None | Left | New visual. Tokens only |
| Operator box | Custom `<button>` | Card checked | Left | Part of the graph: fixed size, placed by coordinates, with hot and bottleneck states Card does not have |
| Bottleneck badge | Custom | Chip and Token checked | Left | Radiant has no status badge |
| Longer wait corner mark | Custom | None | Left | Part of the graph |
| Operator details list | Custom (label and value rows with dividers) | None | Left | Plain text rows. Tokens only |

## components/queries/QueryViewModal.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Dialog and footer | Radiant | Modal, ModalFooter | None | |
| Close, Cancel query, Confirm cancel, Query profile | Radiant | Button | None | |
| Six facts | Radiant pieces | Typography (Fact) | None | |
| Section labels | Radiant | Typography | None | |
| "No Query profile" note | Radiant | Typography | None | |

## components/queries/ThresholdModal.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Dialog and footer | Radiant | Modal, ModalFooter | None | |
| Cancel, Save | Radiant | Button | None | |
| Explanation and label | Radiant | Typography | None | |
| Seconds field | Radiant | NumberInput | None | |
| Error line | Radiant | Typography | None | |

## components/table/TablePage.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Back to AgentDB (review variant) | Radiant | Link | None | |
| "System table" and the table name | Radiant pieces | Typography | None | PageHeader has no line above the title and no icon-only menu, so the header is laid out here |
| More menu | Radiant | ActionMenu, Button | None | |
| Five tabs | Radiant | Tabs | None | |
| Columns grid | Radiant | Table | Headings changed to sentence case | |
| "Click to edit" | Radiant | Typography | None | |
| Column type | Radiant | Select | Options changed to sentence case | |
| Additive | Radiant | Toggle | None | |
| Aggregation | Radiant | Select | None | |
| Dependents grid | Radiant | Table | Headings and empty message changed to sentence case | |
| Dependency name | Radiant | Link | None | |
| Row count, tab note, missing table | Radiant | Typography, NoData | None | |

## components/table/AgentDBProperties.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Facts | Radiant pieces | Typography (Fact) | None | |
| Last data load | Radiant | Link | None | |
| DDL open and close | Radiant | Button | None | Copy and Alter sit on the same row, which Accordion cannot hold |
| Copy, Alter | Radiant | Button | None | |
| "Semantic search" heading | Radiant | Typography | None | |
| Intro | Radiant | Typography | None | |
| Limit messages | Radiant | Alert | None | |
| Text columns grid | Radiant | Table | Headings changed to sentence case | |
| Pick a column | Radiant | Checkbox | None | |
| Turn off | Radiant | Link | None | |
| Turn on | Radiant | Button | None | |

## components/connections/ConnectionsPage.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Title | Radiant | PageHeader | None | |
| Search | Radiant | SearchBar | None | |
| Create connection | Radiant | Button | None | |
| Connections list with row ticks | Radiant | Table | "CSV Data upload" and the empty message changed to sentence case | |
| Connection name | Radiant | Link | None | |
| Exact time on hover | Was custom (browser tooltip) | Tooltip | Replaced | |
| Author | Radiant | Avatar | None | |
| Row menu | Radiant | ActionMenu, Button | None | |
| "Showing 1 - 3" | Radiant | Typography | None | |

## components/connections/ConnectionPage.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Back to Connections | Radiant | Link | None | |
| Name and description | Radiant pieces | Typography | None | PageHeader cannot show the source tile beside the title or an icon-only More |
| Edit, Manage tables, More | Radiant | Button | None | |
| Search | Radiant | SearchBar | None | |
| Tables list with row ticks | Radiant | Table | Empty message changed to sentence case | |
| Table name | Radiant | Link | None | |
| Exact time on hover | Was custom (browser tooltip) | Tooltip | Replaced | |
| Creator | Radiant | Avatar | None | |
| "Showing 1 - 3" | Radiant | Typography | None | |
| Missing connection | Radiant | NoData | None | |

## components/connections/SourceTile.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Letter tile of a source | Custom | ConnectorLogo and Avatar checked | Left | Same reason as on the Tables list: no warehouse logos, and the fallbacks are round with a solid fill. Uses the accent tokens |

## components/connections/ConnectionWizard.tsx

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Flow name and step title | Radiant pieces | Typography | WizardHeader was used in the check, then taken out again | WizardHeader cannot show a title without its progress bar and buttons |
| Segmented progress bar, at the foot | Custom | WizardHeader and ProgressBar checked | Put back at the foot | WizardHeader draws it under the title only. ProgressBar is one bar, not segments |
| Cancel, Back, Next row, at the foot | Radiant pieces | Link (Cancel), Button (Back, Next) | Put back at the foot: Cancel left, Back and Next right | Radiant has no wizard footer. The product and the PM's notes have these at the foot |
| Search data source | Radiant | SearchBar | None | |
| Group headings | Radiant | Typography | None | |
| Source tiles | Was custom `<button>` | Card, interactive and selectable | Replaced | |
| Rule between form sections | Was custom `<hr>` | Divider | Replaced | |
| Name, description, URI, warehouse, client ID, role | Radiant | TextInput | "Description (Optional)" changed to "Description (optional)" | |
| Client secret | Radiant | TextInput | None | Works, but TextInput does not offer a password type; the prototype passes it through |
| Catalog type | Radiant | Select | None | |
| Use storage credentials | Radiant | Checkbox | None | |
| "Connection tips" heading | Radiant | Typography | None | |
| Namespace and table ticks | Radiant pieces | Checkbox | None | NestedCheckbox cannot show "Added" or the Columns link on a row |
| "Added" | Radiant | Typography | None | |
| Columns | Radiant | Link | None | |
| Search tables | Radiant | SearchBar | None | |
| Column ticks | Radiant | Checkbox | None | |
| Confirm dialog | Radiant | Modal, ModalFooter, Button | None | |
| Tips bullet list | Custom `<ul>` | List checked | Left | List is for rows of items you act on or reorder. Typography has no bullet list |

## components/csv/CsvFlow.tsx

Rebuilt after the check to match the live product's Upload CSV. The frame is shared with create connection (`components/flow/FlowFrame.tsx`).

| Element | Radiant or custom | Radiant component | Action taken | Why, if left custom |
|---|---|---|---|---|
| Step title | Radiant pieces | Typography | WizardHeader taken out again | Same as create connection |
| Segmented progress bar, at the foot | Custom | WizardHeader and ProgressBar checked | Put back at the foot | Same as create connection |
| Cancel | Radiant | Link | A link again, on the left of the footer, as in the product | |
| Back, Next and the two finish buttons | Radiant | Button | On the right of the footer | |
| Box around the drop zone | Radiant | Card | None | |
| Drop zone | Custom | FileUploader checked | Replaced FileUploader | FileUploader is a field and a button. The product has a large dashed area. Tokens only |
| File mark in the drop zone (plus, then "CSV") | Custom, with Radiant's plus Icon | Icon and Illustration checked | New | Icons stop at 18px, there is no CSV icon, and no file illustration |
| "Drag a file…", the file name, the 50 MB line | Radiant | Typography | None | |
| Click here to upload a file | Radiant | Link | None | It opens the browser's file picker through a hidden file field |
| Use a sample file (prototype only) | Radiant | Link, small | None | |
| Answers | Radiant | Radio | None | |
| Guidance heading and text | Radiant | Typography | None | |
| Learn more | Radiant | Link | None | |
| Checking connections | Radiant | LoadingIndicator | None | |
| CSV file name | Radiant | TextInput | None | |
| Review grid | Radiant | Table, compact | None | |
| Data type | Radiant | Select | "Select type" is a disabled first option, which reads as the menu's heading | |
| Lock | Radiant | Icon | None | |
| Three dots and "Uploading your CSV file…" | Radiant | DotLoader | New | |
| Dimmed layer behind the dots | Custom | OverlayLoading checked | New | OverlayLoading's dots are blue and bounce; the product's are the grey DotLoader ones. The layer is one tinted box |
| Success picture | Radiant | Illustration | None | |
| Success text | Radiant | Typography | None | |
| Question with its answers as one group | Custom `<fieldset>` | FormControl checked | Left | Radiant has no radio group. FormControl's label points at one field, which is wrong for a set of radios |
| Guidance bullet list | Custom `<ul>` | List checked | Left | Same as the tips list |

## Exploration 2 (fixes from blind test, round 1, 16 Dec)

Everything new sits behind `hasFixes()`. Tokens only; the dark scan reports 0 findings; six changed screens were looked at in dark.

**Radiant components**

| Element | Radiant component |
|---|---|
| Toast with a type and an action ("Open table", "View in AgentDB") | Toast (`type`, `actionText`, `onAction`) |
| Status on Tables, Queries, Loads, the query view, semantic search | Icon (`checkmark-circle`, `cross-circle`, `clock`, `minus`) and Typography. Replaces the hand-drawn dot in x2 |
| Reasons for Unavailable, "External" | Tooltip |
| Copy that reads "Copied" | Button (icon swaps `copy` to `checkmark`) |
| Row menu that opens up or down; table page menu items | ActionMenu, ActionMenuItemGroup, ActionMenuItem. A small wrapper measures the room and passes `placement` |
| View DDL, Failed load and Load details, Failed query | Modal, ModalFooter, Button, Link, Typography |
| "Stop this query?" | ConfirmDialog |
| "Stop query", "Add a column" (under the Columns grid), Show all 12 | Button |
| "See why", "Details", model names | Link |
| Blocked change: the reason | Alert (warning, multi-line) |
| Query profile: where the time went; the profile rule | Alert (info) |
| Loads search | SearchBar |
| "No queries yet", "No loads yet" | NoData |
| Empty-state cards, with what each does | Card (interactive), Icon (`arrow-right`), Typography |
| Catalog picker: tick, table name, partial tick on a namespace | Checkbox (`indeterminate`), Button (tertiary) |
| Dependents by model | Table, Link, Typography |
| Load CSV: Done, the colocation line, the table's name on success | Button, Typography |
| Flow footer with no Cancel and one more button | Link, Button (same frame as before) |

**Custom, and why**

| Element | Why |
|---|---|
| Toast dock (fixed, foot of the window) | Radiant's Toast has no position: its `position` prop sets no placement. Layout only |
| `button svg { pointer-events: none }` in x2 | Works round lost clicks on icon glyphs: Radiant's icons redraw their paths when a Button shows its pressed state. The fix belongs in `src/components` |
| Row tint for a new or changed table | An animation on the Table's row, found with `:has()`. Table has no row state for it |
| Code under a heading row with Copy (`CodeBlock`) | Radiant has no code block. Same custom box as before, with Copy moved off the code |
| Source mark (`SourceMark`): logo, or a grey tile with a Radiant icon or a letter | ConnectorLogo ships no warehouse logos. One mark for AgentDB and Connections; the coloured letter tiles stay in Phase 1 and x1 |
| Tables filter that looks like a Select | A Radiant Button restyled by a class. Select picks one value; the filter picks several |
| Two-line cells (time over "2 hours ago", name over the catalog table) | Typography in a small flex column. Table has no secondary line |
| Reason box in Failed load and Failed query | Radiant pieces (Typography, Copy button) in a tinted box. Alert takes a plain string and no Copy |
| List of models in a blocked change | Radiant Links in a bordered grid |
| Clock time ("Today, 8:43 AM") | A formatter in `lib/format.ts` |

Not from Radiant's content rules: dialog titles "Failed load", "Failed query" and a table's name on View DDL do not start with a verb. They name what is shown.

## Exploration 3 (fixes from blind test, round 2, 16 Dec)

Everything new sits behind `hasRound2()`. Tokens only; the dark scan reports 0 findings; six changed screens were looked at in dark. The designer asked for "full Radiant", so `src/components` and the icon registry were read again for each custom piece.

**Radiant components**

| Element | Radiant component |
|---|---|
| "Add table" menu in the page header | Button (primary, `caret-down` trailing) as the trigger of ActionMenu, with ActionMenu items (icon and name, no description: designer's ruling). SplitButton was looked at and not used: the ruling is that none of the four is a default |
| Page title and description beside that menu | PageHeader, with the button laid over its title row. PageHeader's `actions` take a label and a click only, not a menu |
| Pager on Queries and Loads | Pagination.Range. Replaces the custom "Page 1 of 7, Previous, Next" |
| Every dialog, including Stop this query and the connection confirm | Modal (M1 or M2), ModalFooter, Button. ConfirmDialog is no longer used in x3: it has no title bar and centres its content |
| Drop warning under the statement; later-load note in load details | Alert (warning; success or info with `linkText`) |
| Reasons for On, Off, Unavailable; "Opens load instructions"; full source label; failed-load size | Tooltip |
| The four totals | Card and Typography, one card |
| Turn on, Turn off per column | Button (secondary small, tertiary small) |
| "Ask an administrator" | Button |
| Empty Queries and Loads | NoData with Illustration |
| Source with no logo | Icon (`database`) in the quiet tile. No letters |
| Unavailable | Icon (`info-circle`), like On and Off |

**Custom, and why**

| Element | Radiant options considered | Why it is still custom |
|---|---|---|
| Red Run for a statement that destroys data | Button has primary, secondary, tertiary and no destructive variant. ConfirmDialog's `danger` status keeps a blue button. ActionMenuItem's `destructive` is a text colour | A Radiant Button with one class that sets Radiant's failure colour |
| Fixed column widths | Table takes `width` per column but lays out automatically | One class sets `table-layout: fixed` and a smallest width per list |
| Marked row while its menu is open | Table's `selected` row needs `selectable`, which adds a checkbox column | `:has()` on the row, with Table's own selected-row colour |
| "New" tag on a table just added | Chip and Token are for attributes, measures and filters; ManageTags is an editor; there is no badge | A small pill from tokens |
| Name with a line hanging under it | Table has no secondary line | Typography, placed under the name |
| Sortable headings on Queries and Loads | Table's `sortable` sorts only the page it is given | Unchanged from before |
| Hover colour of a tab | Tabs draws a hovered tab in the selected colour | One CSS rule in the prototype. The fix belongs in `src/components` |
| Escape handling | Modal and ActionMenu close on Escape, but Radiant Play's page also leaves the prototype on it | A listener in the prototype takes the key first while a menu or dialog is open |
| Soft edges on the query graph | ScrollArea was looked at; it has no edge hint | A token-only background on the scroll box |
| "How to read it" list in View DDL | List is for rows you act on; Typography has no definition list | A two-column list from tokens |
| Running time that counts | Nothing in Radiant | A one-second timer |

Not from Radiant's content rules: tooltips here are sentences, because the designer ruled that reasons live in tooltips. "DDL of orders" does not start with a verb.

## Tokens

- Dark scan: 0 findings. Dark ready and Geist ready.
- No hex, `rgb()`, named colours or raw font sizes in TSX or CSS. Every CSS variable used is defined in `src/styles/tokens.css`.
- Fixed in this check: the control panel shadow now uses the theme's menu shadow (it used a light-only shadow); the stop icon and the old banner border use spacing and border-width tokens; a hand-typed letter-spacing on the Bottleneck badge is gone; the legend's hand-set sizes went with the move to Legend.
- What is left in pixels is layout only: column and panel widths (280px, 520px and so on), the graph's box size, and 1px or 2px borders, which is how Radiant's own components write them.
- Two inline styles remain, both in the operator graph, to place boxes by coordinates.

## Content

Sentence case was applied where text was typed in capitals or title case: the grid headings on the table page and AgentDB properties, Attribute and Measure, "No rows to show", "CSV data upload", "Description (optional)" and "Bottleneck". No other wording was changed. Left as they are: "Add to Collection", "Context Center" and "Analyst Studio" (product names), SUM and the other aggregations (function names), and operator names in the graph (they come from the engine).

## Still custom, and what Radiant would need

| Still custom | Where | What Radiant would need |
|---|---|---|
| Status dot and label; Bottleneck badge | Every list; query profile | A status badge with success, failure, in progress and neutral tones |
| Code box and SQL colours; the Table DDL statement box | Dialogs, table page, query profile | A code block, and a code editor field with syntax colours |
| Source logo and letter tile | Tables list, Connections, create connection | Warehouse logos in ConnectorLogo (Snowflake, Databricks, BigQuery, Redshift, Postgres, Iceberg) and a square, tinted fallback |
| Sortable column heading | Queries, Loads | Table sorting the caller can control (current sort and an on-sort callback), so lists can sort before paging |
| "Page 1 of 7", Previous, Next | Queries, Loads | A simple Pagination variant with that wording |
| Stop square | Queries, query view | A stop icon |
| Source suggestions on a typed field | Table DDL | A combo box: Select that accepts a typed value |
| An action beside a field's label (Templates, Start from an example) | Table DDL options C and D | A slot at the right of FormControl's label |
| Template blanks: marked, selected, Tab to the next | Table DDL options B, C and D | Part of a code editor field: placeholders in inserted text |
| Footer of a full-window flow: segmented progress bar over Cancel, Back, Next | Create connection, Load CSV | A wizard footer, or a WizardHeader option to put progress and buttons at the foot |
| Drop zone and its file mark | Load CSV | A large drop-area style of FileUploader, with a file icon and a CSV icon at 40px or more |
| Dimmed layer under the three dots | Load CSV | DotLoader as an option of OverlayLoading |
| Question with radio answers | Load CSV | A radio group with a legend |
| Bullet lists | Create connection, Load CSV | A bullet list in Typography |
| Example prompt boxes | Use via MCP | A quiet quote or callout block |
| Operator graph, its boxes, wait mark and details list | Query profile | Nothing. This is a new visual and should stay local |
| Floating control panel | Prototype controls | Nothing. Not product UI |

Smaller gaps found on the way: Select has no borderless style and no menu heading, and its menu stops at 280px; Table's sideways scroll cuts off a menu that opens under a short table (the review grid turns that off); NoData caps its description at 320px; PageHeader has no line above the title, no leading icon and no icon-only action; TextInput has no password type; Menu.Item puts its description on the label's line; section Alerts are capped at 454px wide and cut long messages; Alert text cannot be bold.

## Not checked by eye

- Dark mode after these changes (the scan passes; no screen was looked at in dark).
- Step 3 of create connection, the tooltips on hover, and the review variant of Use via MCP.
- Deep links to steps inside a flow were landing on the wrong step under `npm run dev`. Fixed after the check: the on-load step now runs once. `?screen=8`, `9`, `16`, `17` and `18` were each looked at and land on the right step.
- The rebuilt Load CSV, the create connection footer and the two new AgentDB page states were looked at in light only.

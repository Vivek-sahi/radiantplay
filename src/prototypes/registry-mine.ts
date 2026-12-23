/**
 * My Registry — Designer-owned
 *
 * This file is YOURS. Add your own prototypes here.
 * Upstream (main repo) never touches this file — so it never conflicts when you sync.
 *
 * Usage:
 *   1. Run /new-prototype or ask Claude to create a prototype
 *   2. Claude will add the entry here automatically
 *   3. Your prototypes appear in the gallery under "My prototypes"
 *
 * Example entry:
 *   import React from 'react';
 *   import { ProjectMeta } from './registry-core';
 *
 *   const MyPrototype = React.lazy(() => import('./MyPrototype'));
 *
 *   export const myRegistry: ProjectMeta[] = [
 *     {
 *       id: 'MyPrototype',
 *       name: 'My Prototype',
 *       description: 'What it does',
 *       author: 'Your Name',
 *       lastModified: '2026-04-08',
 *       component: MyPrototype,
 *     },
 *   ];
 */

import React from 'react';
import { ProjectMeta } from './registry-core';
import DataStudioThumbnail from './thumbnails/DataStudio.svg';
import DataModelEditorThumbnail from './thumbnails/DataModelEditor.svg';

const DataStudioMVP = React.lazy(() => import('./DataStudioMVP'));
const DataStudioV2 = React.lazy(() => import('./DataStudioV2'));
const DataStudio15 = React.lazy(() => import('./DataStudio15'));
const DataNotebook = React.lazy(() => import('./DataNotebook'));
const SpotterPrep = React.lazy(() => import('./SpotterPrep'));
const SpotterPrep2 = React.lazy(() => import('./SpotterPrep2'));
const NearStore = React.lazy(() => import('./NearStore'));
const DataCache = React.lazy(() => import('./DataCache'));
const AgentDBStore = React.lazy(() => import('./AgentDBStore'));
const WorkbookInThoughtSpot = React.lazy(() => import('./WorkbookInThoughtSpot'));
const WorkbookInThoughtSpotHome = React.lazy(() => import('./WorkbookInThoughtSpot/Home'));
const WorkbookFilm = React.lazy(() => import('./WorkbookFilm'));
const AgentDBMVP = React.lazy(() => import('./AgentDBMVP'));
const AgentDBPhase1 = React.lazy(() => import('./AgentDBPhase1'));
const AgentDBBuild = React.lazy(() => import('./AgentDBBuild'));
const AgentDBMVPHome = React.lazy(() => import('./AgentDBMVP/Home'));
const SearchDataOnDataModelexplorations = React.lazy(() => import('./SearchDataOnDataModelexplorations'));
const SearchDataOnDataModelFinal = React.lazy(() => import('./SearchDataOnDataModelFinal'));

export const myRegistry: ProjectMeta[] = [
  {
    id: 'WorkbookInThoughtSpotHome',
    name: 'Workbook in ThoughtSpot · Project home',
    description: 'The landing for the Workbook project: the prototype, repo and the two workflow recordings. Sections are TBD.',
    author: 'Vivek Sahi',
    lastModified: '2026-11-04',
    component: WorkbookInThoughtSpotHome,
    section: 'mine',
    theme: 'global',
  },
  {
    id: 'WorkbookInThoughtSpot',
    name: 'Workbook in ThoughtSpot',
    description: 'A spreadsheet object that Spotter works on, beside Apps and Liveboards. Step 1: the entry points, a Workbook chip under the home prompt bar and Workbooks under Library.',
    author: 'Vivek Sahi',
    lastModified: '2026-11-03',
    component: WorkbookInThoughtSpot,
    section: 'mine',
    // Follows light and dark (Vivek, 3 Nov): scan:dark finds nothing outside vendor/agentic-ds, whose
    // findings are connector brand colours in screens this prototype doesn't use.
    theme: 'global',
  },
  {
    id: 'WorkbookFilm',
    name: 'Workbook film screens',
    description: 'Screens for the Workbooks film: the FY26 Regional review Liveboard and one Answer opened from it with Download. ?scene=liveboard or ?scene=answer.',
    author: 'Vivek Sahi',
    lastModified: '2026-11-04',
    component: WorkbookFilm,
    section: 'mine',
    theme: 'global',
  },
  {
    id: 'AgentDBBuild',
    name: 'AgentDB for build',
    description: 'The AgentDB design for engineering: the PM\'s approach (separate AgentDB page, AgentDB properties tab) in Radiant, with the PRD\'s rules for CSV, Table DDL and Iceberg tables. Every screen and state is in the gear menu.',
    author: 'Vivek Sahi',
    lastModified: '2026-12-23',
    component: AgentDBBuild,
    section: 'mine',
    theme: 'global',
    look: 'radiant-3',
  },
  {
    id: 'AgentDBPhase1',
    name: 'AgentDB Phase 1',
    description: 'The PM\'s AgentDB design (v7, 11 Dec) rebuilt screen for screen in Radiant: the AgentDB page with Tables, Queries and Loads, Table DDL, Load data, Use via MCP, Load CSV, the table page with AgentDB properties and semantic search, Iceberg connections, query view and query profile. A faithful baseline; nothing is improved.',
    author: 'Vivek Sahi',
    lastModified: '2026-12-16',
    component: AgentDBPhase1,
    section: 'mine',
    theme: 'global',
    look: 'radiant-3',
  },
  {
    id: 'AgentDBMVPHome',
    name: 'AgentDB MVP · Project home',
    description: 'The landing for the AgentDB MVP project: architecture, information architecture, key flows that open the prototype, the demo script, design decisions, change log, resources.',
    author: 'Vivek Sahi',
    lastModified: '2026-10-19',
    component: AgentDBMVPHome,
    section: 'mine',
  },
  {
    id: 'AgentDBMVP',
    name: 'AgentDB MVP',
    description: 'Standalone AgentDB console. v6 (27 Oct, default): v5 plus Live mode, the console follows the demo terminal (?live=1). v5 (26 Oct): the team-review build, Precision instrument look, SQL workbench, Ingestion. v1 to v4 stay behind the gear menu.',
    author: 'Vivek Sahi',
    lastModified: '2026-10-27',
    component: AgentDBMVP,
    section: 'mine',
  },
  {
    id: 'AgentDBStore',
    name: 'AgentDB Store',
    description: 'AgentDB as a standalone data product — Phase 1: bring your ETL\'d data. Concept prototype of the Store UX PRD (load access, table management, visibility).',
    author: 'Vivek Sahi',
    lastModified: '2026-09-24',
    component: AgentDBStore,
    section: 'mine',
  },
  {
    id: 'SearchDataOnDataModelFinal',
    name: 'SearchDataOnDataModelFinal',
    description: 'Final design — the search/query experience on a data model, locked to the chosen direction.',
    author: 'Komal Bains',
    lastModified: '2026-09-11',
    thumbnail: DataModelEditorThumbnail,
    component: SearchDataOnDataModelFinal,
    section: 'mine',
  },
  {
    id: 'SearchDataOnDataModelexplorations',
    name: 'SearchDataOnDataModelexplorations',
    description: 'Copy of Data model editor — working exploration of the search/query experience on top of a data model.',
    author: 'Komal Bains',
    lastModified: '2026-09-02',
    thumbnail: DataModelEditorThumbnail,
    component: SearchDataOnDataModelexplorations,
    section: 'mine',
  },
  {
    id: 'DataCache',
    name: 'Data Cache',
    description: 'ThoughtSpot Data Cache for the product-led motion: the Pulse caching workflow, with the empty states turned into hooks. Query hours in the plan, estimated savings per model and for the org, Cache Model from the list. Layouts, heroes, boxes and scenarios in the settings panel (gear, bottom-left).',
    author: 'Vivek Sahi',
    lastModified: '2026-11-04',
    component: DataCache,
    section: 'mine',
    theme: 'global',
    look: 'radiant-3',
  },
  {
    id: 'NearStore',
    name: 'Near Store',
    description: 'ThoughtSpot data caching offering — cache live Snowflake model data into ThoughtSpot to cut query costs.',
    author: 'Vivek Sahi',
    lastModified: '2026-07-02',
    component: NearStore,
    section: 'mine',
  },
  {
    id: 'DataStudioMVP',
    name: 'Data Studio - MVP',
    description: 'The MVP journey — one warehouse, metadata only. Connect, select tables, choose columns, join, check semantics, add formulas and filters, and enable the model for Spotter.',
    author: 'Vivek Sahi',
    lastModified: '2026-08-17',
    thumbnail: DataStudioThumbnail,
    component: DataStudioMVP,
    section: 'mine',
  },
  {
    id: 'DataStudioV2',
    name: 'Data Studio — Agentic UX',
    description: 'Agentic workspace for data teams to build, clean, join, and publish AI-ready data models.',
    author: 'Vivek Sahi',
    lastModified: '2026-04-23',
    thumbnail: DataStudioThumbnail,
    component: DataStudioV2,
    section: 'mine',
  },
  {
    id: 'DataStudio15',
    name: 'Data Studio 1.5 — high-code notebook',
    description: 'Frozen snapshot of the high-code, notebook-based modeling UX — preserved for stakeholder comparison against the V2 no-code canvas approach.',
    author: 'Vivek Sahi',
    lastModified: '2026-07-02',
    thumbnail: DataStudioThumbnail,
    component: DataStudio15,
    section: 'mine',
  },
  {
    id: 'DataNotebook',
    name: 'Data Notebook — Hex-style',
    description: 'Reactive multi-source data notebook with a notebook agent — real in-browser SQL (DuckDB) and Python (Pyodide).',
    author: 'Vivek Sahi',
    lastModified: '2026-06-11',
    component: DataNotebook,
    section: 'mine',
  },
  {
    id: 'SpotterPrep2',
    name: 'SpotterPrep v2',
    description: 'Data quality prep for ThoughtSpot — confidence-gated agentic flow with rules chain.',
    author: 'Vivek Sahi',
    lastModified: '2026-05-26',
    component: SpotterPrep2,
    section: 'mine',
    group: 'SpotterPrep',
  },
  {
    id: 'SpotterPrep',
    name: 'SpotterPrep',
    description: 'Column-level data quality prep for ThoughtSpot data models. Profile, detect issues, apply fixes scheduled on cache refresh.',
    author: 'Vivek Sahi',
    lastModified: '2026-04-09',
    component: SpotterPrep,
    section: 'mine',
    group: 'SpotterPrep',
  },
];

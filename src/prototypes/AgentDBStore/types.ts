// AgentDB Store — Phase 1 (bring your ETL'd data) concept prototype.
// Vocabulary follows the PRD: plain-English types, no Doris/DB terms in user-facing surfaces.

/** Fixed plain-English type list (PRD Req 2: "Types come from a fixed list, not every Doris type"). */
export type ColumnTypeId =
  | 'text'
  | 'long-text'
  | 'whole-number'
  | 'big-whole-number'
  | 'decimal'
  | 'high-precision-decimal'
  | 'date'
  | 'datetime'
  | 'boolean';

export interface ColumnTypeDef {
  id: ColumnTypeId;
  label: string;
  /** Widening target (PRD Req 3: only changes that let the column hold more). */
  widensTo?: ColumnTypeId;
  /** Label used in the widen menu, e.g. "Allow more decimal places". */
  widenLabel?: string;
}

export interface Column {
  id: string;
  name: string;
  type: ColumnTypeId;
  /** Identifying column (PRD: "Which column(s) identify a row?"). Locked against type changes. */
  isKey: boolean;
  /** Set while a widen is running (PRD Req 3 step 4: the only status indicator in the feature). */
  updating?: boolean;
}

export type TableState = 'empty' | 'loaded';

export interface StoreTable {
  id: string;
  name: string;
  schema: string;
  columns: Column[];
  /** Answer to the one yes/no question: will the ETL tool update or replace rows? */
  updatesRows: boolean;
  /** Advanced option: split by date on this column name (null = not split). */
  splitByDate: string | null;
  state: TableState;
  /** A load is currently arriving from the customer's ETL tool. Blocks drop and truncate (PRD Req 4). */
  loading: boolean;
  rowCount: number;
  sizeBytes: number;
  lastUpdated: string | null; // ISO
  createdAt: string; // ISO
}

export interface LoadCredentials {
  endpoint: string;
  port: string;
  database: string;
  username: string;
  password: string;
  createdAt: string; // ISO
  revoked: boolean;
}

/** A pending inline change on the table detail column list (PRD Req 3). */
export type PendingChange =
  | { kind: 'add'; id: string; name: string; type: ColumnTypeId }
  | { kind: 'rename'; id: string; columnId: string; from: string; to: string }
  | { kind: 'widen'; id: string; columnId: string; from: ColumnTypeId; to: ColumnTypeId };

/** A sample file the customer can "upload" in create-table step 2. */
export interface SampleFile {
  fileName: string;
  kind: 'CSV' | 'Parquet';
  sizeLabel: string;
  /** Columns we "infer" from the header. */
  columns: Array<{ name: string; type: ColumnTypeId }>;
  /** Suggested identifying columns for the demo story. */
  suggestedKeys: string[];
}

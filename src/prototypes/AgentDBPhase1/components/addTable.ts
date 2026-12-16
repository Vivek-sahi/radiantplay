// Exploration 3: the four ways to add a table, written once (designer's ruling after the blind test,
// round 2). The "Add table" menu in the page header and the four cards of the empty page show the
// same names, in the same order. Only the cards show the one-line descriptions.
import type { IconName } from '@/components';
import type { Store } from '../store';
import { openIcebergWizard } from './connections/wizardStart';

export type AddWay = { id: string; icon: IconName; title: string; text: string; /** What the card's last line says the click does. */ go: string; open: (s: Store) => void };

export const ADD_WAYS: AddWay[] = [
  { id: 'csv', icon: 'upload', title: 'Upload a CSV', text: 'Load a file of up to 50 MB. Its columns become the table.', go: 'Choose a file', open: (s) => s.go({ kind: 'csv' }) },
  { id: 'ddl', icon: 'table', title: 'Create table', text: 'Write the table in SQL. Then load it from a pipeline.', go: 'Write the statement', open: (s) => s.setDialog({ kind: 'ddl' }) },
  { id: 'iceberg', icon: 'database', title: 'Connect Iceberg', text: 'Query Iceberg tables where they are. Nothing is copied.', go: 'Fill in the catalog', open: (s) => openIcebergWizard(s) },
  { id: 'mcp', icon: 'cord', title: 'Load via MCP', text: 'Shows how to connect an AI agent that creates and loads tables.', go: 'See how to connect', open: (s) => s.setDialog({ kind: 'mcp' }) },
];

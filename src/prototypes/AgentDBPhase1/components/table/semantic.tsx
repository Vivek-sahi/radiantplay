// Exploration 5 and 6: semantic search for one table, shared by AgentDB properties (5) and the
// Columns grid (6). Same rules and messages as the AgentDB properties tab of Exploration 3.
import React, { useEffect, useRef, useState } from 'react';
import { Select, Typography } from '@/components';
import type { TableColumn } from '@/components';
import type { Store } from '../../store';
import type { AgentTable, Col, Semantic } from '../../types';
import { isTextType, parseRows, SEM_MAX } from '../../lib/format';
import { Hint, Status } from '../bits';
import css from './table.module.css';

const BUILD_MS = 4000;

/** What the semantic search section says first. */
export const SEM_INTRO =
  'Finds values by meaning, not exact spelling. A search for "refund" also finds "money back". Turn it on for the text columns people search by. Names and descriptions are good choices. IDs and codes are not. It takes effect in Spotter, when a question uses a value from these columns.';

/** Why semantic search cannot be used on this table, or null when it can. */
export const semReason = (t: AgentTable, /** Exploration 7 (designer's ruling, 18 Dec): Iceberg tables have semantic search too. */ icebergOk = false): string | null => {
  if (t.iceberg && !icebergOk) return 'Not available for Iceberg tables. They are queried in place.';
  if (t.warehouse) return 'Semantic search works on data stored in ThoughtSpot. This table points at your warehouse.';
  if (parseRows(t.rows) > SEM_MAX) return `This table is too big for semantic search. ${t.id} has ${t.rows} rows. The limit is 1 million rows.`;
  if (!t.cols.some((c) => isTextType(c.type))) return `${t.id} has no text columns. Semantic search works on text columns.`;
  return null;
};

/** Turn semantic search on or off for one column. The index builds for a few seconds. */
export const useSemantic = (store: Store, table: AgentTable) => {
  const latest = useRef(store);
  latest.current = store;
  const id = table.id;
  const set = (names: string[], from: Semantic | null, to: Semantic) =>
    store.setTables((prev) => prev.map((t) => (t.id !== id ? t : { ...t, cols: t.cols.map((c) => (names.includes(c.name) && (from === null || c.semantic === from) ? { ...c, semantic: to } : c)) })));
  const turnOn = (name: string) => {
    set([name], '', 'building');
    store.say(`Building the index for ${name}. You can leave this page.`);
    window.setTimeout(() => {
      const now = latest.current.tables.find((t) => t.id === id);
      if (!now?.cols.some((c) => c.name === name && c.semantic === 'building')) return;
      set([name], 'building', 'on');
      latest.current.say(`Semantic search is on for ${id}.${name}`, { type: 'success' });
    }, BUILD_MS);
  };
  const turnOff = (name: string) => {
    set([name], null, '');
    store.say(`Semantic search turned off for ${name}`, { type: 'success' });
  };
  return { turnOn, turnOff };
};

/**
 * A column just added, from the flash the DDL dialog sets. It keeps a "New" tag for as long as the
 * page stays open, so the change is marked where it shows.
 */
export const useNewCols = (store: Store, table: AgentTable): string[] => {
  const [cols, setCols] = useState<string[]>([]);
  const { flash, setFlash } = store;
  useEffect(() => {
    if (!flash?.col || flash.id !== table.id) return;
    const col = flash.col;
    setCols((c) => (c.includes(col) ? c : c.concat(col)));
    setFlash(null);
  }, [flash, setFlash, table.id]);
  return cols;
};

/** The column name, with a "New" tag when it was just added. */
export const ColName: React.FC<{ name: string; isNew: boolean }> = ({ name }) => (
  <span className={css.colName}>
    {name}
  </span>
);

/**
 * The semantic search column of a grid: one dropdown, On or Off, like the other dropdowns in the
 * grid (designer's ruling, 17 Dec). Building the index is told by toasts, not in the cell. A column
 * that is not text, or a table semantic search cannot use, shows why in place of the dropdown.
 */
export const semColumns = (table: AgentTable, sem: ReturnType<typeof useSemantic>, icebergOk = false): TableColumn<Col>[] => {
  const reason = semReason(table, icebergOk);
  return [
    {
      key: 'semantic',
      label: 'Semantic search',
      width: '164px',
      render: (_v, c) =>
        !isTextType(c.type) ? (
          <Hint tip="Semantic search works on text columns.">
            <Typography variant="body-normal" color="gray-light" as="span" noMargin>
              Not for this type
            </Typography>
          </Hint>
        ) : reason ? (
          <Status tone="neutral" icon="info-circle" label="Unavailable" tip={reason} quiet focusable />
        ) : (
          <Select
            size="small"
            fullWidth
            aria-label={`Semantic search for ${c.name}`}
            options={[
              { id: 'on', label: 'On' },
              { id: 'off', label: 'Off' },
            ]}
            value={c.semantic ? 'on' : 'off'}
            onChange={(v) => {
              if (v === 'on' && !c.semantic) sem.turnOn(c.name);
              if (v === 'off' && c.semantic) sem.turnOff(c.name);
            }}
          />
        ),
    },
  ];
};

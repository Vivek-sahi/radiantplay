// Exploration 7, "Unified": the Storage page's Cached models tab. A cached model is a copy ThoughtSpot
// keeps of the warehouse data a model uses, refreshed on a schedule. It lists by model, with the
// tables inside each (designer, 18 Dec). Read only here; caching is set on the model.
import React from 'react';
import { Table, Typography } from '@/components';
import type { TableColumn } from '@/components';
import type { Store } from '../../store';
import { Status } from '../bits';
import shared from '../shared.module.css';
import css from './unified.module.css';

type Cached = { id: string; model: string; tables: string[]; refreshed: string; every: string; status: 'ok' | 'failed'; size: string };

export const CACHED: Cached[] = [
  { id: 'revops', model: 'GTM RevOps', tables: ['SFDC_ACCOUNT', 'SFDC_OPPORTUNITY'], refreshed: '2 hours ago', every: 'Every 6 hours', status: 'ok', size: '3.4 GB' },
  { id: 'mixpanel', model: 'Mixpanel Daily Events', tables: ['MP_EVENT_DAILY'], refreshed: '9 hours ago', every: 'Daily, 2:00 AM', status: 'ok', size: '11.8 GB' },
  { id: 'people', model: 'People and celebrations', tables: ['EMPLOYEE_CELEBRATIONS_VIEW'], refreshed: '1 day ago', every: 'Daily, 2:00 AM', status: 'failed', size: '96 MB' },
];

export const CachedModelsTab: React.FC<{ store: Store }> = () => {
  const columns: TableColumn<Cached>[] = [
    { key: 'model', label: 'Model' },
    { key: 'tables', label: 'Tables in the cache', render: (_v, c) => c.tables.join(', ') },
    { key: 'refreshed', label: 'Last refresh', width: '140px' },
    { key: 'every', label: 'Schedule', width: '160px' },
    {
      key: 'status',
      label: 'Status',
      width: '160px',
      render: (_v, c) => (c.status === 'ok' ? <Status tone="success" label="Refreshed" /> : <Status tone="failure" label="Refresh failed" tip="The warehouse did not answer. The cache keeps the last good copy." focusable />),
    },
    { key: 'size', label: 'Size', align: 'right', width: '96px' },
  ];
  return (
    <div>
      <Typography variant="body-normal" color="gray" noMargin>
        Copies of the warehouse data these models use. ThoughtSpot refreshes each on its schedule; turn caching on or off on the model.
      </Typography>
      <div className={`${shared.tableWrap} ${css.cachedList}`}>
        <Table bordered rowKey="id" data={CACHED as unknown as Record<string, unknown>[]} columns={columns as unknown as TableColumn<Record<string, unknown>>[]} />
      </div>
    </div>
  );
};

/** Exploration 10: the model caches' total size in GB, and how many refreshes failed, for Storage's totals. */
export const cacheTotals = (): { gb: number; failed: number; models: number } => {
  const toGb = (v: string) => (/MB/.test(v) ? parseFloat(v) / 1000 : parseFloat(v));
  return { gb: CACHED.reduce((a, c) => a + toGb(c.size), 0), failed: CACHED.filter((c) => c.status === 'failed').length, models: CACHED.length };
};

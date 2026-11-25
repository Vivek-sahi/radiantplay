import React from 'react';
import ReactECharts from 'echarts-for-react';
import { LiveboardHeader } from '@components/LiveboardHeader';
import { ActionMenu } from '@components/ActionMenu';
import { Button } from '@components/Button';
import { Icon } from '@components/icons';
import { Typography } from '@components/Typography';
import { Horizontal, Vertical } from '@components/Layout';
import { KPIChart } from '../_shared/tiles/charts/KPIChart';
import { useChartTheme } from '../_shared/tiles/chartTheme';
import { chartFont } from '../_shared/tiles/chartPalette';
import { ACTUAL, BY_QUARTER, KPIS, MARGIN, PLAN, QUARTERS, REGIONS } from './data';
import styles from './WorkbookFilm.module.css';

// Screens for the Workbooks film (Vivek, 4 Nov 2026): "a normal day of a user using ThoughtSpot and
// doing some analysis". The opening of the film: the FY26 Regional review Liveboard, then one Answer
// opened from it with ⋯ → Download. Built from Radiant (LiveboardHeader, ActionMenu) and the shared
// Liveboard tile kit (KPIChart, chart theme), with the same FY26 numbers as the Workbook prototype.
// ?scene=liveboard (default) or ?scene=answer. Not a product prototype: the film captures these.

const columnOption = (t: ReturnType<typeof useChartTheme>, big = false) => ({
  backgroundColor: 'transparent',
  textStyle: { fontFamily: chartFont },
  grid: { top: 36, bottom: 8, left: 8, right: 8, containLabel: true },
  legend: { top: 0, right: 0, textStyle: { color: t.ui.labelColor, fontSize: big ? 14 : 12 }, itemWidth: 10, itemHeight: 10 },
  xAxis: { type: 'category', data: REGIONS, axisLine: { lineStyle: { color: t.ui.axis } }, axisTick: { show: false }, axisLabel: { color: t.ui.labelColor, fontSize: big ? 14 : 12 } },
  yAxis: { type: 'value', axisLabel: { color: t.ui.labelColor, formatter: (v: number) => `$${v}B`, fontSize: big ? 13 : 11 }, splitLine: { lineStyle: { color: t.ui.gridLine } } },
  series: [
    { name: 'Actual revenue', type: 'bar', data: ACTUAL, barMaxWidth: big ? 64 : 28, itemStyle: { color: t.colors[0], borderRadius: [4, 4, 0, 0] } },
    { name: 'Plan revenue', type: 'bar', data: PLAN, barMaxWidth: big ? 64 : 28, itemStyle: { color: t.colors[1], borderRadius: [4, 4, 0, 0] } },
  ],
});

const lineOption = (t: ReturnType<typeof useChartTheme>) => ({
  backgroundColor: 'transparent',
  textStyle: { fontFamily: chartFont },
  grid: { top: 16, bottom: 8, left: 8, right: 16, containLabel: true },
  xAxis: { type: 'category', data: QUARTERS, boundaryGap: false, axisLine: { lineStyle: { color: t.ui.axis } }, axisTick: { show: false }, axisLabel: { color: t.ui.labelColor } },
  yAxis: { type: 'value', axisLabel: { color: t.ui.labelColor, formatter: (v: number) => `$${v}M` }, splitLine: { lineStyle: { color: t.ui.gridLine } } },
  series: [{ type: 'line', data: BY_QUARTER, smooth: true, symbolSize: 6, lineStyle: { width: 3, color: t.colors[0] }, itemStyle: { color: t.colors[0] }, areaStyle: { color: t.colors[0], opacity: 0.08 } }],
});

const barOption = (t: ReturnType<typeof useChartTheme>) => ({
  backgroundColor: 'transparent',
  textStyle: { fontFamily: chartFont },
  grid: { top: 8, bottom: 8, left: 8, right: 40, containLabel: true },
  xAxis: { type: 'value', min: 40, axisLabel: { color: t.ui.labelColor, formatter: (v: number) => `${v}%` }, splitLine: { lineStyle: { color: t.ui.gridLine } } },
  yAxis: { type: 'category', data: REGIONS, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: t.ui.labelColor } },
  series: [{ type: 'bar', data: MARGIN, barMaxWidth: 22, itemStyle: { color: t.colors[2], borderRadius: [0, 4, 4, 0] }, label: { show: true, position: 'right', color: t.ui.valueColor, formatter: (p: { value: number }) => `${p.value}%` } }],
});

const Tile: React.FC<{ title: string; description?: string; className: string; children: React.ReactNode }> = ({ title, description, className, children }) => (
  <div className={`${styles.tile} ${className}`}>
    <div className={styles.tileHead}>
      <Typography variant="content-label">{title}</Typography>
      {description && <Typography variant="footnote" color="gray">{description}</Typography>}
    </div>
    <div className={styles.tileBody}>{children}</div>
  </div>
);

const Liveboard: React.FC = () => {
  const t = useChartTheme();
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <LiveboardHeader
          mode="view"
          title="FY26 Regional review"
          activeTab="overview"
          tabs={[{ id: 'overview', label: 'Overview' }, { id: 'regions', label: 'Regions' }, { id: 'plan', label: 'Plan vs actual' }]}
          filters={[{ label: 'Fiscal year', value: 'FY26' }, { label: 'Region', value: 'All regions' }]}
          onTabChange={() => undefined}
          onEdit={() => undefined}
          onSave={() => undefined}
          onCancel={() => undefined}
        />
      </div>
      <div className={styles.canvas}>
        {KPIS.map((k) => (
          <Tile key={k.title} title={k.title} className={styles.kpi}>
            <KPIChart value={k.value} period={k.period} trend={k.trend} trendLabel={k.trendLabel} trendCompare="" sparkData={k.spark} />
          </Tile>
        ))}
        <Tile title="Revenue vs plan by region" description="FY26, actual and plan" className={styles.wide}>
          <ReactECharts option={columnOption(t)} style={{ height: '100%' }} />
        </Tile>
        <Tile title="Revenue by quarter" description="Total revenue, last 8 quarters" className={styles.narrow}>
          <ReactECharts option={lineOption(t)} style={{ height: '100%' }} />
        </Tile>
        <Tile title="Gross margin by region" description="FY26" className={styles.half}>
          <ReactECharts option={barOption(t)} style={{ height: '100%' }} />
        </Tile>
      </div>
    </div>
  );
};

/** One Answer, opened from its tile: the chart large, and ⋯ with Download. */
const Answer: React.FC = () => {
  const t = useChartTheme();
  return (
    <div className={styles.answer}>
      <div className={styles.answerHead}>
        <Horizontal gap={12} align="center">
          <Button variant="tertiary" size="small" iconOnly icon="chevron-left" iconPosition="leading">Back to FY26 Regional review</Button>
          <Vertical gap={0}>
            <Typography variant="modal-title">Revenue vs plan by region</Typography>
            <Typography variant="footnote" color="gray">From FY26 Regional review · Finance model</Typography>
          </Vertical>
        </Horizontal>
        <Horizontal gap={8} align="center">
          <Button variant="secondary" size="small">Edit</Button>
          <Button variant="secondary" size="small" icon="pin" iconPosition="leading">Pin</Button>
          <ActionMenu
            placement="bottom-end"
            trigger={<Button variant="tertiary" size="small" iconOnly icon="more" iconPosition="leading">More</Button>}
          >
            <ActionMenu.Group>
              <ActionMenu.Item label="Present" icon={<Icon name="expand" size="s" />} />
              <ActionMenu.Item label="Show underlying data" icon={<Icon name="table" size="s" />} />
            </ActionMenu.Group>
            <ActionMenu.Group>
              <ActionMenu.Item label="Download as PDF" icon={<Icon name="download" size="s" />} />
              <ActionMenu.Item label="Download as CSV" icon={<Icon name="download" size="s" />} />
              <ActionMenu.Item label="Download as XLSX" icon={<Icon name="download" size="s" />} />
            </ActionMenu.Group>
            <ActionMenu.Group>
              <ActionMenu.Item label="Schedule" icon={<Icon name="calendar-cleaned" size="s" />} />
              <ActionMenu.Item label="Share" icon={<Icon name="share" size="s" />} />
            </ActionMenu.Group>
          </ActionMenu>
        </Horizontal>
      </div>
      <div className={styles.answerBody}>
        <Typography variant="body-normal" color="gray">Total revenue and Plan revenue by Region, Fiscal year FY26</Typography>
        <div className={styles.answerChart}>
          <ReactECharts option={columnOption(t, true)} style={{ height: '100%', minHeight: 520 }} />
        </div>
      </div>
    </div>
  );
};

const WorkbookFilm: React.FC = () => {
  const scene = new URLSearchParams(window.location.search).get('scene');
  return scene === 'answer' ? <Answer /> : <Liveboard />;
};

export default WorkbookFilm;

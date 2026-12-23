import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Alert, Breadcrumb, Button, Card, Legend, Link, Modal, NoData, PageHeader, Typography } from '@/components';
import { sysVar } from '@tokens/colors';
import type { Store } from '../../store';
import { fmtDur, fmtRows, fmtSize, friendly, NOW } from '../../lib/format';
import { hasFixes, hasRound2 } from '../../explorations';
import { Code, CodeBlock } from '../bits';
import shared from '../shared.module.css';
import { fmtT, profGraph, whatItDoes, type ProfNode } from './profile';
import styles from './queries.module.css';

/* Node size and spacing of the graph, as the PM prototype lays it out. */
const NW = 250;
const NH = 76;
const CX = 280;
const RY = 110;
const GX = 22;
const GY = 22;
const nx = (n: ProfNode) => GX + n.c * CX;
const ny = (n: ProfNode) => GY + n.r * RY;

/**
 * Query profile: a page in the PM's design and up to Exploration 2. Exploration 3 shows the same
 * content in a modal (ProfileModal, below). The SQL statement first (collapsed), five numbers to compare
 * with the same query elsewhere, then the operator graph with the details of the selected operator.
 */
export const ProfilePage: React.FC<{ store: Store; queryId: number; /** Exploration 3: shown inside ProfileModal, which has the title and Close. */ inModal?: boolean }> = ({ store, queryId, inModal }) => {
  const q = store.queries.find((x) => x.id === queryId);
  const g = useMemo(() => (q ? profGraph(q) : { nodes: [], edges: [] }), [q]);
  const N = g.nodes;
  // The slowest operator is selected on open.
  const [selIndex, setSelIndex] = useState<number | null>(() => {
    const i = N.findIndex((n) => n.bn);
    return i < 0 ? null : i;
  });
  const [sqlOpen, setSqlOpen] = useState(false);
  const canvas = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, '');

  // On open, bring the selected operator to the middle of the graph.
  useEffect(() => {
    // The app shell scrolls inside its own container, so start this page at its top.
    if (!inModal) top.current?.scrollIntoView({ block: 'start' });
    const nc = canvas.current;
    const n = nc?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (nc && n) nc.scrollTop = n.offsetTop - (nc.clientHeight - n.offsetHeight) / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const back = () => (inModal ? store.setDialog({ kind: 'query', id: queryId }) : store.go({ kind: 'agentdb', tab: 'queries' }));

  if (!q) {
    return (
      <div className={shared.page}>
        <NoData title="Query profile" description="This query is no longer listed." />
      </div>
    );
  }

  const sel = selIndex == null ? null : N[selIndex];
  const fixes = hasFixes(store.exploration);
  const r2 = hasRound2(store.exploration);
  /** Exploration 2: the slowest operator, to say in a sentence where the time went. */
  const slowest = fixes ? N.find((n) => n.bn) : undefined;
  const W = GX + (Math.max(...N.map((n) => n.c)) + 1) * CX - 8;
  const H = GY + (Math.max(...N.map((n) => n.r)) + 1) * RY;
  const tiles: [string, string][] = [
    ['Total time', fmtDur(q.ms)],
    ['Rows returned', fmtRows(q.ret)],
    ['Rows scanned', fmtRows(q.scanRows)],
    ['Bytes scanned', fmtSize(q.scanB)],
    ['Peak memory', fmtSize(q.mem)],
  ];
  const details: [string, string][] = sel
    ? [
        ['Execution max', fmtT(sel.max)],
        ['Execution average', fmtT(sel.avg)],
        ['Wait max', fmtT(sel.wait)],
        ['Rows produced', sel.rows],
      ]
    : [];

  return (
    <div className={inModal ? styles.profInModal : `${shared.page} ${styles.profPage}`} ref={top}>
      {/* Exploration 2 on: the way back is a Radiant Breadcrumb (in the modal) or PageHeader
          breadcrumbs (on the page). Phase 1 keeps the PM's link. */}
      {!fixes && (
        <div>
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              back();
            }}
          >
            {inModal ? '‹ Back to query' : '‹ Queries'}
          </Link>
        </div>
      )}
      {fixes && inModal && <Breadcrumb items={[{ label: 'Query', onClick: back }, { label: 'Query profile' }]} showCurrent={false} />}
      <div className={styles.profHead}>
        {!inModal &&
          (fixes ? (
            <PageHeader title="Query profile" breadcrumbs={[{ label: 'Queries', onClick: back }]} />
          ) : (
            <Typography variant="page-title" color="base" as="h1" noMargin>
              Query profile
            </Typography>
          ))}
        {fixes ? (
          <Typography variant="body-normal" color="gray-light" as="span" noMargin>
            Query {q.qid}
          </Typography>
        ) : (
          <span className={`${shared.mono} ${styles.qid}`}>Query {q.qid}</span>
        )}
        {/* Exploration 2: who ran it and when, so the profile can be matched to the list. */}
        {fixes && (
          <Typography variant="body-normal" color="gray" noMargin>
            Run by {q.user}, {friendly(NOW - q.age * 1000)}, on {q.tables.join(', ')}
          </Typography>
        )}
      </div>

      <div className={styles.profSql}>
        <div>
          <Button variant="tertiary" size="small" icon={sqlOpen ? 'chevron-down' : 'chevron-right'} aria-expanded={sqlOpen} onClick={() => setSqlOpen(!sqlOpen)}>
            SQL statement
          </Button>
        </div>
        {sqlOpen &&
          (fixes ? (
            <CodeBlock sql wrap what="the SQL statement">
              {q.sql}
            </CodeBlock>
          ) : (
          <div className={styles.wrapCode}>
            <Code sql onCopy={() => store.say('Copied')}>
              {q.sql}
            </Code>
          </div>
          ))}
      </div>

      {/* Exploration 2: where the time went, in a sentence made only of the numbers on this page
          (blind test, round 1, task 9: a "Bottleneck" badge with no plain reason). */}
      {slowest && (
        <div className={styles.profWhy}>
          <Alert
            dismissible={false}
            status="info"
            variant="section-multiline"
            message={`The slowest step is ${slowest.name}${slowest.sub ? ` on ${slowest.sub}` : ''}. It ran for up to ${fmtT(slowest.max)} of the ${fmtDur(q.ms)} total and produced ${slowest.rows} rows. It is marked Bottleneck in the graph.${r2 && whatItDoes(slowest) ? ` ${slowest.name} is the step that ${whatItDoes(slowest).charAt(0).toLowerCase()}${whatItDoes(slowest).slice(1)}` : ''}`}
          />
        </div>
      )}

      <div className={styles.tiles}>
        {tiles.map(([label, value]) => (
          <Card key={label} className={styles.tile}>
            <Typography variant="footnote" color="gray-light" as="span" noMargin>
              {label}
            </Typography>
            <Typography variant="section-label" color="base" as="span" noMargin className={styles.tileValue}>
              {value}
            </Typography>
          </Card>
        ))}
      </div>

      <div className={styles.legend}>
        <Legend
          dotShape="line"
          items={[
            { color: sysVar('content-secondary'), label: 'Data flow' },
            ...(g.edges.some((e) => e[2]) ? [{ color: sysVar('content-warning'), label: 'Execution dependency' }] : []),
          ]}
        />
        <Legend
          dotShape="square"
          items={[
            { color: sysVar('content-failure'), label: 'Longer execution' },
            { color: sysVar('content-warning'), label: 'Longer wait' },
          ]}
        />
      </div>

      {/* Exploration 3: how to read the graph, in two plain lines (round 2: "Exec max" and "Wait max"
          had no gloss, and nothing showed that the graph scrolls). */}
      {r2 && (
        <Typography variant="footnote" color="gray-light" noMargin>
          The result is at the top and the tables are at the bottom. Scroll the graph to see every step. Exec is the time a step spent working. Wait is the time it spent waiting on other steps.
        </Typography>
      )}

      <div className={`${styles.profGrid} ${sel ? '' : styles.profGridOne}`}>
        <div className={styles.graphWrap}>
          <div className={r2 ? `${styles.graphScroll} ${styles.graphFit}` : styles.graphScroll} ref={canvas} tabIndex={0} aria-label="Execution graph">
            <div className={styles.graphInner} style={{ width: W, height: H }}>
              <svg className={styles.graphSvg} width={W} height={H} aria-hidden>
                <defs>
                  <marker id={`${uid}-flow`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M0 0 L10 5 L0 10 Z" className={styles.headFlow} />
                  </marker>
                  <marker id={`${uid}-dep`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M0 0 L10 5 L0 10 Z" className={styles.headDep} />
                  </marker>
                </defs>
                {g.edges.map((e) => {
                  const a = N[e[0]];
                  const b = N[e[1]];
                  // A dashed line across is an execution dependency; a solid line up is data flow.
                  return e[2] ? (
                    <line key={`${e[0]}-${e[1]}`} className={styles.edgeDep} x1={nx(a)} y1={ny(a) + NH / 2} x2={nx(b) + NW + 7} y2={ny(b) + NH / 2} markerEnd={`url(#${uid}-dep)`} />
                  ) : (
                    <line key={`${e[0]}-${e[1]}`} className={styles.edgeFlow} x1={nx(a) + NW / 2} y1={ny(a)} x2={nx(b) + NW / 2} y2={ny(b) + NH + 7} markerEnd={`url(#${uid}-flow)`} />
                  );
                })}
              </svg>
              {N.map((n) => (
                // A raw button: an operator is a box placed on the graph that selects itself. No Radiant
                // component is a positioned, pressable box (Card has no pressed state), so the text inside
                // is Typography and only the box is styled here.
                <button
                  key={n.i}
                  type="button"
                  className={[styles.node, n.hot && styles.nodeHot, n.bn && styles.nodeBottleneck, selIndex === n.i && styles.nodeSelected].filter(Boolean).join(' ')}
                  style={{ left: nx(n), top: ny(n) }}
                  aria-pressed={selIndex === n.i}
                  onClick={() => setSelIndex(n.i)}
                >
                  <span className={styles.nodeName}>
                    <Typography variant="content-label-subhead" color="base" as="span" noMargin>
                      {n.name}
                    </Typography>
                    {n.sub && (
                      <Typography variant="footnote" color="gray-light" as="span" noMargin className={styles.nodeSub}>
                        {n.sub}
                      </Typography>
                    )}
                  </span>
                  {/* Exploration 3: the Bottleneck tag sits just above the box, clear of its border. */}
                  {n.bn && (
                    <Typography variant="caption" color="white" as="span" noMargin className={r2 ? `${styles.badge} ${styles.badgeOut}` : styles.badge}>
                      Bottleneck
                    </Typography>
                  )}
                  <span className={styles.nodeStats}>
                    <span>
                      <Typography variant="footnote" color="gray-light" as="span" noMargin className={styles.statLabel}>
                        Exec max
                      </Typography>
                      <Typography variant="content-label-subhead" color="base" as="span" noMargin className={styles.statValue}>
                        {fmtT(n.max)}
                      </Typography>
                    </span>
                    <span>
                      <Typography variant="footnote" color="gray-light" as="span" noMargin className={styles.statLabel}>
                        {/* Exploration 3: the "Longer wait" mark sits beside the number it is about, at the legend's size. */}
                        {r2 && n.late && <i className={styles.waitDot} aria-label="Longer wait" role="img" />}
                        Wait max
                      </Typography>
                      <Typography variant="content-label-subhead" color="base" as="span" noMargin className={styles.statValue}>
                        {fmtT(n.wait)}
                      </Typography>
                    </span>
                    <span>
                      <Typography variant="footnote" color="gray-light" as="span" noMargin className={styles.statLabel}>
                        Rows
                      </Typography>
                      <Typography variant="content-label-subhead" color="base" as="span" noMargin className={styles.statValue}>
                        {n.rows}
                      </Typography>
                    </span>
                  </span>
                  {!r2 && n.late && <i className={styles.waitMark} title="Longer wait" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {sel && (
          <aside className={styles.details} aria-label="Operator details">
            <div className={styles.detailsCap}>
              <Typography variant="overline" color="gray-light" as="span" noMargin>
                Operator details
              </Typography>
              <Button variant="tertiary" size="small" iconOnly icon="cross" onClick={() => setSelIndex(null)}>
                Close operator details
              </Button>
            </div>
            <Typography variant="section-label" color="base" as="h3" noMargin>
              {sel.name}
            </Typography>
            {sel.sub && (
              <Typography variant="body-normal" color="gray-light" noMargin>
                {sel.sub}
              </Typography>
            )}
            {r2 && whatItDoes(sel) && (
              <Typography variant="body-normal" color="gray" noMargin>
                {whatItDoes(sel)}
              </Typography>
            )}
            <dl className={styles.detailsList}>
              {details.map(([label, value]) => (
                <React.Fragment key={label}>
                  <Typography variant="footnote" color="gray-light" as="dt" noMargin>
                    {label}
                  </Typography>
                  <Typography variant="body-normal" color="base" as="dd" noMargin>
                    {value}
                  </Typography>
                </React.Fragment>
              ))}
            </dl>
          </aside>
        )}
      </div>
    </div>
  );
};

/**
 * Exploration 3 (designer's ruling, 16 Dec): the Query profile opens over the list, from the query
 * view, and Back returns to that query. It takes Radiant's largest modal, because the graph needs the
 * room and would otherwise scroll inside a box that scrolls. That size has Close in its title bar and no
 * footer, so Back is a link at the top, as on the page. Close leaves both and shows the list as it was.
 */
export const ProfileModal: React.FC<{ store: Store; id: number }> = ({ store, id }) => {
  if (!store.queries.some((q) => q.id === id)) return null;
  return (
    <Modal isOpen onClose={() => store.setDialog(null)} title="Query profile" size="M4">
      <ProfilePage store={store} queryId={id} inModal />
    </Modal>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Button, Card, Checkbox, Divider, Link, Modal, ModalFooter, SearchBar, Select, TextInput, Typography } from '@/components';
import type { Store } from '../../store';
import { DSRC, ICE_CAT, ICE_EX, wizColsOf, type Conn, type IceCat } from '../../data/connections';
import { newTable } from '../../data/tables';
import { ME, NOW, stamp } from '../../lib/format';
import { FlowFooter, FlowHeader } from '../flow/FlowFrame';
import flow from '../flow/flow.module.css';
import { SourceTile } from './SourceTile';
import { wizardStartStep } from './wizardStart';
import { hasFixes, hasRound2, hasUnified, hasV2 } from '../../explorations';
import { Dialog } from '../bits';
import shared from '../shared.module.css';
import styles from './connections.module.css';

type Wiz = IceCat & {
  mode: 'new' | 'edit';
  id: number | null;
  step: number;
  src: string | null;
  /** Search of the data sources. */
  q: string;
  name: string;
  desc: string;
  busy: boolean;
  /** Search of the catalog's tables. */
  tq: string;
  /** Tables picked, as namespace.table. */
  pick: string[];
  /** Columns left out, by table. */
  off: Record<string, string[]>;
  /** The highlighted table, whose columns show on the right. */
  cur: string | null;
  err: string;
};
type Field = 'name' | 'desc' | 'uri' | 'wh' | 'cid' | 'sec' | 'role';

const BLANK = { q: '', busy: false, tq: '', pick: [], off: {}, cur: null, err: '' };

function wizNew(conns: Conn[]): Wiz {
  const n = conns.filter((c) => c.type === 'Iceberg').length;
  return { ...BLANK, mode: 'new', id: null, step: 1, src: null, name: `iceberg_lake${n ? `_${n + 1}` : ''}`, desc: '', ...ICE_EX };
}
function wizEdit(c: Conn, step: number): Wiz {
  return { ...BLANK, mode: 'edit', id: c.id, step, src: 'Iceberg', name: c.name, desc: c.desc || '', ...(c.cat ?? ICE_EX) };
}
function wizOk(w: Wiz): boolean {
  const has = (k: Field) => !!String(w[k]).trim();
  return has('name') && /^https?:\/\/\S+/i.test(w.uri.trim()) && has('wh') && has('cid') && has('sec') && (w.vend || has('role'));
}
const wizCan = (w: Wiz): boolean => (w.step === 1 ? w.src === 'Iceberg' : w.step === 2 ? wizOk(w) && !w.busy : w.mode === 'edit' || w.pick.length > 0);
const wizGo = (w: Wiz): string => (w.step < 3 ? (w.busy ? 'Connecting…' : 'Next') : w.mode === 'new' ? 'Create connection' : 'Update connection');

/**
 * Create connection, the flow on the Connections page today: select a data source, name and
 * configure, select tables. Iceberg is one more source, under Data lake catalogs. Only the Iceberg
 * REST catalog for now, so the catalog type is fixed. With `connId` it edits that connection.
 */
export const ConnectionWizard: React.FC<{ store: Store; connId?: number; /** Exploration 2: opened from AgentDB's Connect Iceberg. */ from?: 'agentdb' }> = ({ store, connId, from }) => {
  const fixes = hasFixes(store.exploration);
  const [w, setW] = useState<Wiz>(() => {
    const c = connId == null ? undefined : store.conns.find((x) => x.id === connId);
    if (c) return wizEdit(c, wizardStartStep());
    // From AgentDB, Iceberg is picked already: that is what the person asked for.
    // Exploration 3 (blind test, round 2, task 7): and the flow opens on the Iceberg form. The
    // picker of twenty other sources, with an "AgentDB" tile among them, is not shown at all.
    if (from === 'agentdb' && hasRound2(store.exploration)) return { ...wizNew(store.conns), src: 'Iceberg', step: 2 };
    return from === 'agentdb' ? { ...wizNew(store.conns), src: 'Iceberg' } : wizNew(store.conns);
  });
  const r2 = hasRound2(store.exploration);
  /** Exploration 3: opened from AgentDB, the flow has two steps (the form, the tables) and ends in AgentDB. */
  const direct = r2 && from === 'agentdb' && connId == null;
  const [confirm, setConfirm] = useState(false);
  /** Unified options (designer's ruling, 18 Dec): Iceberg tables are removed here, in the connection, by unticking them. */
  const [unpick, setUnpick] = useState<string[]>([]);
  const unified = hasUnified(store.exploration);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const nw = w.mode === 'new';
  const set = (p: Partial<Wiz>) => setW((prev) => ({ ...prev, ...p }));
  /** Tables of this connection that are already added. */
  const has = (key: string) => w.id != null && store.tables.some((t) => t.iceberg?.connId === w.id && t.iceberg.table === key);

  const close = () => store.go(w.id == null ? (from === 'agentdb' ? { kind: 'agentdb', tab: 'tables' } : { kind: 'connections' }) : { kind: 'connection', id: w.id });

  const save = () => {
    const at = stamp(NOW);
    const cat: IceCat = { uri: w.uri.trim(), wh: w.wh.trim(), cid: w.cid, sec: w.sec, role: w.role, vend: w.vend };
    const name = w.name.trim();
    const id = w.id ?? Math.max(0, ...store.conns.map((c) => c.id)) + 1;
    if (nw) {
      const c: Conn = { id, type: 'Iceberg', name, desc: w.desc.trim(), csv: 'Disabled', policy: 'Default', age: 0, author: ME, cat };
      store.setConns((prev) => [c, ...prev]);
    } else {
      store.setConns((prev) => prev.map((c) => (c.id === id ? { ...c, name, desc: w.desc.trim(), age: 0, cat } : c)));
    }
    if (unified && unpick.length) store.setTables((prev) => prev.filter((t) => !(t.iceberg?.connId === id && unpick.includes(t.iceberg.table))));
    // A table takes its catalog name; if that is taken, namespace_table, then table_2, table_3…
    const taken = new Set(store.tables.map((t) => t.id));
    const added = w.pick.map((key) => {
      const p = key.split('.');
      const off = w.off[key] || [];
      let tn = p[1];
      let i = 2;
      if (taken.has(tn)) tn = `${p[0]}_${p[1]}`;
      while (taken.has(tn)) tn = `${p[1]}_${i++}`;
      taken.add(tn);
      return newTable({
        id: tn,
        source: 'Iceberg',
        made: 'iceberg',
        rows: '',
        size: '',
        created: at,
        modified: at,
        loaded: 'Queried in place',
        iceberg: { connId: id, table: key },
        cols: wizColsOf(key)
          .filter((x) => !off.includes(x[0]))
          .map((x) => ({ name: x[0], type: x[1], notNull: false, semantic: '' as const })),
        tail: `-- Iceberg table, queried in place\n-- connection: ${name}\n-- table: ${key}`,
      });
    });
    if (added.length) store.setTables((prev) => prev.concat(added));
    const n = w.pick.length;
    setConfirm(false);
    const newIds = added.map((t) => t.id).sort();
    if (direct && newIds.length) {
      // Exploration 3 (blind test, round 2, task 7): the person came from AgentDB to get tables into
      // AgentDB, so that is where the flow ends: on the Tables list, with every new table marked.
      // The connection itself is one click away, from the message.
      store.go({ kind: 'agentdb', tab: 'tables' });
      store.setFlash({ id: newIds[0], kind: 'new', ids: newIds });
      store.say(`${name} connected. ${n} table${n === 1 ? '' : 's'} added.`, {
        type: 'success',
        action: { label: 'View connection', run: () => store.go({ kind: 'connection', id }) },
      });
      return;
    }
    store.go({ kind: 'connection', id });
    if (hasV2(store.exploration)) {
      // Exploration 10 (blind test, round 3): ThoughtSpot, never AgentDB, and the message leads to Data objects.
      store.say(n ? `${nw ? `${name} created. ` : ''}${n} table${n === 1 ? '' : 's'} added to ThoughtSpot.` : `${name} updated`, {
        type: 'success',
        action: newIds.length
          ? {
              label: 'View in Data objects',
              run: () => {
                store.go({ kind: 'objects' });
                store.setFlash({ id: newIds[0], kind: 'new', ids: newIds });
              },
            }
          : undefined,
      });
      return;
    }
    if (r2) {
      // Exploration 3: started from Connections, the flow still ends on the connection. The message
      // leads to AgentDB, where every new table is marked, not only the first.
      store.say(n ? `${nw ? `${name} created. ` : ''}${n} table${n === 1 ? '' : 's'} added to AgentDB.` : `${name} updated`, {
        type: 'success',
        action: newIds.length
          ? {
              label: 'View in AgentDB',
              run: () => {
                store.go({ kind: 'agentdb', tab: 'tables' });
                store.setFlash({ id: newIds[0], kind: 'new', ids: newIds });
              },
            }
          : undefined,
      });
      return;
    }
    if (fixes) {
      // Exploration 2: the message stays at the foot of the window and leads to the new tables.
      const firstNew = added[0]?.id;
      store.say(n ? `${nw ? `${name} created. ` : ''}${n} table${n === 1 ? '' : 's'} added to AgentDB.` : `${name} updated`, {
        type: 'success',
        action: firstNew
          ? {
              label: 'View in AgentDB',
              run: () => {
                store.go({ kind: 'agentdb', tab: 'tables' });
                store.setFlash({ id: firstNew, kind: 'new' });
              },
            }
          : undefined,
      });
      return;
    }
    store.say(n ? `${nw ? `${name} created. ` : ''}${n} table${n === 1 ? '' : 's'} added to AgentDB.` : `${name} updated`);
  };

  const next = () => {
    if (!wizCan(w)) return;
    if (w.step === 1) {
      set({ step: 2 });
      return;
    }
    if (w.step === 2) {
      const nm = w.name.trim().toLowerCase();
      if (store.conns.some((c) => c.id !== w.id && c.name.toLowerCase() === nm)) {
        set({ err: 'A connection with this name exists.' });
        return;
      }
      set({ err: '', busy: true });
      timer.current = window.setTimeout(() => set({ busy: false, step: 3 }), 700);
      return;
    }
    if (!w.pick.length && !(unified && unpick.length)) {
      save();
      return;
    }
    setConfirm(true);
  };

  /** Ticks or unticks tables. Ticking highlights the first of them. */
  const pickKeys = (keys: string[], on: boolean) => {
    const pick = on ? w.pick.concat(keys.filter((k) => !w.pick.includes(k))) : w.pick.filter((k) => !keys.includes(k));
    let cur = w.cur;
    if (on) cur = keys[0] || w.cur;
    else if (!cur || !pick.includes(cur)) cur = pick[pick.length - 1] || null;
    set({ pick, cur });
  };

  const toggleCol = (col: string, on: boolean) => {
    if (!w.cur) return;
    const off = w.off[w.cur] || [];
    if (!on) {
      if (off.length >= wizColsOf(w.cur).length - 1) {
        store.say('Keep at least one column');
        return;
      }
      set({ off: { ...w.off, [w.cur]: off.concat(col) } });
    } else set({ off: { ...w.off, [w.cur]: off.filter((x) => x !== col) } });
  };

  const fld = (label: string, k: Field, placeholder?: string, password?: boolean) => (
    <TextInput
      label={label}
      placeholder={placeholder || ''}
      value={w[k]}
      onChange={(e) => set({ [k]: e.target.value, err: '' })}
      autoComplete="off"
      spellCheck={false}
      error={k === 'name' && !!w.err}
      errorMessage={k === 'name' && w.err ? w.err : undefined}
      autoFocus={k === 'name'}
      {...(password ? ({ type: 'password' } as object) : {})}
    />
  );

  let title: string;
  let body: React.ReactNode;

  if (w.step === 1) {
    title = 'Select a data source';
    const q = w.q.trim().toLowerCase();
    // Exploration 10: no "AgentDB" tile among the sources (blind test, round 3).
    const groups = DSRC.map(([g, l]) => [g, l.filter((n) => (!q || n.toLowerCase().includes(q)) && !(hasV2(store.exploration) && n === 'AgentDB'))] as const).filter(([, l]) => l.length);
    body = (
      <div className={styles.step1}>
        <div className={styles.sourceSearch}>
          <SearchBar size="md" placeholder="Search data source" value={w.q} onChange={(v) => set({ q: v })} onClear={() => set({ q: '' })} />
        </div>
        {groups.map(([g, l]) => (
          <React.Fragment key={g}>
            <div className={styles.group}>
              <Typography variant="section-label" as="h2" noMargin>
                {g}
              </Typography>
            </div>
            <div className={styles.tiles}>
              {l.map((n) => (
                <Card
                  key={n}
                  interactive
                  isSelected={w.src === n}
                  className={styles.sourceTile}
                  onClick={() => {
                    if (n !== 'Iceberg') store.say('Only Iceberg is part of this prototype');
                    else set({ src: w.src === 'Iceberg' ? null : 'Iceberg' });
                  }}
                  {...({ 'aria-pressed': w.src === n } as object)}
                >
                  <SourceTile name={n} large fixes={fixes} generic={r2} />
                  <Typography variant="body-normal" color="base" as="span" noMargin>
                    {n}
                  </Typography>
                </Card>
              ))}
            </div>
          </React.Fragment>
        ))}
        {!groups.length && (
          <Typography variant="body-normal" color="gray-light" className={styles.none} noMargin>
            No data source matches.
          </Typography>
        )}
      </div>
    );
  } else if (w.step === 2) {
    title = 'Name and configure your connection';
    body = (
      <div className={styles.step2}>
        <div
          className={styles.form}
          onKeyDown={(e) => {
            const t = e.target as HTMLInputElement;
            if (e.key === 'Enter' && t.tagName === 'INPUT' && t.type !== 'checkbox') next();
          }}
        >
          <Typography variant="section-label" as="h2" noMargin>
            Name and describe the connection
          </Typography>
          {fld('Name', 'name')}
          {fld('Description (optional)', 'desc')}
          <Divider />
          <Select
            label="Catalog type"
            options={[{ id: 'rest', label: 'Iceberg REST catalog' }]}
            value="rest"
            disabled
            fullWidth
            helperText={r2 ? 'Iceberg REST catalog is the only type for now.' : 'Only Iceberg for now. More catalog types later.'}
          />
          {fld('Catalog URI', 'uri', 'https://host/api/catalog')}
          {fld('Warehouse', 'wh', 'Catalog or warehouse name')}
          <div className={styles.pair}>
            {fld('Client ID', 'cid')}
            {fld('Client secret', 'sec', '', true)}
          </div>
          <Checkbox label="Use storage credentials from the catalog" checked={w.vend} onChange={(v) => set({ vend: v })} />
          {/* Exploration 3: what the other choice asks for (round 2: unticking was a leap in the dark). */}
          {r2 && (
            <Typography variant="footnote" color="gray-light" noMargin className={styles.under}>
              Untick it to give an S3 role ARN for the files.
            </Typography>
          )}
          {!w.vend && fld('S3 role ARN', 'role', 'arn:aws:iam::account:role/name')}
        </div>
        <aside className={styles.tips}>
          <Typography variant="section-label" as="h3" noMargin>
            Connection tips
          </Typography>
          <ul className={styles.tipList}>
            <li>The catalog is the directory of your Iceberg tables. It knows which tables exist and where their files are.</li>
            <li>Client ID and secret are the sign-in the catalog gives to an app.</li>
            <li>Tables are queried in place. Nothing is copied.</li>
          </ul>
        </aside>
      </div>
    );
  } else {
    title = 'Select tables';
    const q = w.tq.trim().toLowerCase();
    const list = ICE_CAT.map(([ns, ts]) => [ns, ts.filter((t) => !q || t[0].includes(q) || ns.includes(q))] as const).filter(([, l]) => l.length);
    // Exploration 2: the columns of any table can be looked at; they can be chosen once it is ticked.
    const looking = fixes && !!w.cur && !w.pick.includes(w.cur);
    const showCols = !!w.cur && (fixes || w.pick.includes(w.cur));
    const off = (w.cur && w.off[w.cur]) || [];
    const cols = showCols ? wizColsOf(w.cur!) : [];
    body = (
      <div className={styles.step3}>
        <div className={styles.left}>
          <Typography variant="body-normal" color="gray" noMargin>
            Connected to{' '}
            <Typography variant="body-normal" color="base" as="span" noMargin>
              {w.uri.trim()}
            </Typography>
          </Typography>
          <SearchBar size="md" placeholder="Search tables" value={w.tq} onChange={(v) => set({ tq: v })} onClear={() => set({ tq: '' })} />
          {/* Exploration 3: how many tables are picked, before the confirm step says so. */}
          {r2 && (
            <Typography variant="footnote" color="gray" noMargin className={shared.num} aria-live="polite">
              {w.pick.length} of {ICE_CAT.reduce((a, x) => a + x[1].length, 0)} tables selected
            </Typography>
          )}
          <div className={r2 ? `${styles.catalog} ${styles.catalogSteady}` : styles.catalog}>
            {list.map(([ns, l]) => {
              const free = l.map((t) => `${ns}.${t[0]}`).filter((k) => !has(k));
              // Ticking a namespace selects all its tables, searched for or not, as the PM prototype does.
              const all = ICE_CAT.find((x) => x[0] === ns)![1].map((t) => `${ns}.${t[0]}`).filter((k) => !has(k));
              return (
                <React.Fragment key={ns}>
                  <div className={styles.namespace}>
                    <Checkbox
                      label={ns}
                      checked={free.length > 0 && free.every((k) => w.pick.includes(k))}
                      // Exploration 2: some but not all tables ticked shows as a partial tick, not an empty box.
                      indeterminate={fixes && free.some((k) => w.pick.includes(k)) && !free.every((k) => w.pick.includes(k))}
                      disabled={!free.length}
                      onChange={(v) => pickKeys(all, v)}
                    />
                  </div>
                  {l.map((t) => {
                    const k = `${ns}.${t[0]}`;
                    const got = has(k);
                    const on = w.pick.includes(k);
                    return (
                      <div key={k} className={[styles.tableRow, (fixes ? w.cur === k : on && w.cur === k) && styles.tableRowOn].filter(Boolean).join(' ')}>
                        <span className={styles.check}>
                          {fixes ? (
                            // Exploration 2: the box ticks, the name shows the columns. Before, a click
                            // on the name unticked the table (blind test, round 1, task 7).
                            <>
                              <Checkbox label={got ? `Keep ${t[0]}` : `Add ${t[0]}`} showLabel={false} checked={got ? !unpick.includes(k) : on} disabled={got && !unified} onChange={(v) => (got ? setUnpick((u) => (v ? u.filter((x) => x !== k) : u.concat(k))) : pickKeys([k], v))} />
                              <Button variant="tertiary" aria-pressed={w.cur === k} aria-label={`Show the columns of ${t[0]}`} onClick={() => set({ cur: k })}>
                                {t[0]}
                              </Button>
                            </>
                          ) : (
                          <Checkbox label={t[0]} checked={got || on} disabled={got} onChange={(v) => pickKeys([k], v)} />
                          )}
                          {got && (
                            <Typography variant="footnote" color="gray-light" as="span" noMargin>
                              {unified && unpick.includes(k) ? 'Will be removed' : 'Added'}
                            </Typography>
                          )}
                        </span>
                        {!fixes && on && w.cur !== k && (
                          <Link
                            href="#"
                            size="small"
                            onClick={(e) => {
                              e.preventDefault();
                              set({ cur: k });
                            }}
                          >
                            Columns
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
            {!list.length && (
              <Typography variant="footnote" color="gray-light" noMargin>
                No table matches.
              </Typography>
            )}
          </div>
        </div>
        <div className={styles.right}>
          {showCols ? (
            <>
              <Typography variant="content-label" as="h3" noMargin>
                Columns in {w.cur} ({looking ? cols.length : `${cols.length - off.length} of ${cols.length}`})
              </Typography>
              {looking && (
                <Typography variant="footnote" color="gray-light" noMargin>
                  Tick {w.cur!.split('.')[1]} on the left to add it. Then you can leave columns out here.
                </Typography>
              )}
              {cols.map((c) => (
                <span key={c[0]} className={styles.check}>
                  <Checkbox label={c[0]} checked={!off.includes(c[0])} disabled={looking} onChange={(v) => toggleCol(c[0], v)} />
                  <Typography variant="footnote" color="gray-light" as="span" noMargin>
                    {c[1]}
                  </Typography>
                </span>
              ))}
            </>
          ) : (
            <>
              <Typography variant="content-label" as="h3" noMargin>
                Columns
              </Typography>
              <Typography variant="footnote" color="gray-light" noMargin>
                {fixes ? 'Click a table name to see its columns.' : 'Select a table to choose its columns.'}
              </Typography>
            </>
          )}
        </div>
      </div>
    );
  }

  const n = w.pick.length;
  const colCount = w.pick.reduce((a, k) => a + wizColsOf(k).length - (w.off[k] || []).length, 0);
  // Exploration 2: three steps, three segments. Four made the last step look like one more was coming.
  const segs = direct ? 2 : nw && !fixes ? 4 : 3;
  // Unified options: removing tables says plainly what happens. Placeholder words.
  const removing = unified ? unpick.map((k) => k.split('.')[1]) : [];
  const removingDeps = unified ? store.tables.filter((t) => t.iceberg?.connId === w.id && unpick.includes(t.iceberg.table)).reduce((a, t) => a + t.deps.length, 0) : 0;
  const confirmText = (
    <>
      {removing.length > 0 && (
        <Typography variant="body-normal" color="gray" noMargin>
          Remove {removing.join(', ')} from ThoughtSpot? {removing.length === 1 ? 'It stays' : 'They stay'} in your lake; ThoughtSpot stops querying {removing.length === 1 ? 'it' : 'them'}.{' '}
          {removingDeps ? `Models using ${removing.length === 1 ? 'it' : 'them'} will break.` : 'No model uses them.'}
        </Typography>
      )}
      {n > 0 && (
      <Typography variant="body-normal" color="gray" noMargin>
        {n} table{n === 1 ? '' : 's'} and {colCount} columns will be added to{' '}
        <Typography variant="body-normal" color="base" as="strong" noMargin>
          {w.name.trim()}
        </Typography>
        .
      </Typography>
      )}
      <Typography variant="footnote" color="gray-light" noMargin>
        {unified ? 'Iceberg tables are queried in place and show up in Data objects.' : 'The tables are queried in place and show up under AgentDB.'}
      </Typography>
    </>
  );

  return (
    <div className={flow.full} role="dialog" aria-modal="true" aria-label={title}>
      <FlowHeader eyebrow={direct ? 'Connect Iceberg' : nw ? 'Create connection' : 'Edit connection'} title={title} />
      <div className={flow.body}>{body}</div>
      {/* The progress bar and Cancel, Back, Next sit at the foot, as in the product today and the PM's notes. */}
      <FlowFooter
        totalSteps={segs}
        currentStep={direct ? w.step - 1 : w.step}
        onCancel={close}
        secondary={w.step > (nw && !direct ? 1 : 2) ? { label: 'Back', disabled: w.busy, onClick: () => set({ step: w.step - 1, err: '' }) } : undefined}
        primary={{ label: wizGo(w), disabled: !wizCan(w), onClick: next }}
      />

      {r2 && confirm && (
        // Exploration 3: the one dialog style, with the same spacing between its two lines.
        <Dialog
          title={nw ? 'Create connection' : 'Update connection'}
          size="M1"
          onClose={() => setConfirm(false)}
          secondary={
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
          }
          primary={
            <Button variant="primary" onClick={save}>
              Confirm
            </Button>
          }
        >
          {confirmText}
        </Dialog>
      )}
      <Modal
        isOpen={confirm && !r2}
        onClose={() => setConfirm(false)}
        title={nw ? 'Create connection' : 'Update connection'}
        size="M1"
        footer={
          <ModalFooter
            secondaryAction={
              <Button variant="secondary" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
            }
            primaryAction={
              <Button variant="primary" onClick={save}>
                Confirm
              </Button>
            }
          />
        }
      >
        <Typography variant="body-normal" color="gray" noMargin>
          {n} table{n === 1 ? '' : 's'} and {colCount} columns will be added to{' '}
          <Typography variant="body-normal" color="base" as="strong" noMargin>
            {w.name.trim()}
          </Typography>
          .
        </Typography>
        <Typography variant="footnote" color="gray-light" noMargin>
          The tables are queried in place and show up under AgentDB.
        </Typography>
      </Modal>
    </div>
  );
};

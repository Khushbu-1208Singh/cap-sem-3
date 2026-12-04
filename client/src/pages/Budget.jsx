import { useEffect, useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Mascot from '../components/Mascot';
import { ErrorNote, Loading, MonthSwitch, Ring } from '../components/ui';
import { tipStyle } from './Dashboard';
import { currencySymbol, daysInMonthOf, errMsg, fmt, shiftMonth, thisMonth, todayStr } from '../utils';

// a stable fingerprint of the form, used to know when there are unsaved changes
const norm = (overall, limits) =>
  JSON.stringify({ o: Number(overall) || 0, l: Object.entries(limits).map(([k, v]) => [k, Number(v) || 0]).filter(([, v]) => v > 0).sort() });
const digits = (v) => v.replace(/[^0-9.]/g, '');

const QUIP = {
  none: 'Pick a number and I will keep watch.',
  chill: 'Looking good. Budget barely scratched.',
  ok: 'Past halfway. Stay sharp.',
  stress: 'Almost at the limit. Easy on the extras.',
  broke: 'Over budget. Reset, then go tighter.',
  dirty: "You changed stuff. Don't forget to save!",
};

export default function Budget() {
  const { user } = useAuth();
  const { categories, version, bump, toast } = useApp();
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [last, setLast] = useState(null);
  const [now, setNow] = useState(null);
  const [overall, setOverall] = useState('');
  const [limits, setLimits] = useState({});
  const [base, setBase] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const cur = user.currency;
  const sym = currencySymbol(cur);
  const expCats = useMemo(() => categories.filter((c) => c.type === 'expense'), [categories]);

  useEffect(() => {
    let live = true;
    setData(null);
    setError('');
    const summary = (m) => api.get('/analytics/summary', { params: { month: m, today: todayStr() } }).then((r) => r.data).catch(() => null);
    Promise.all([api.get(`/budgets/${month}`), summary(shiftMonth(month, -1)), summary(month)])
      .then(([b, l, n]) => {
        if (!live) return;
        const o = b.data.overall ? String(b.data.overall) : '';
        const lim = Object.fromEntries(b.data.categories.map((c) => [c.category, String(c.limit)]));
        setData(b.data); setLast(l); setNow(n); setOverall(o); setLimits(lim); setBase(norm(o, lim));
      })
      .catch((e) => live && setError(errMsg(e)));
    return () => { live = false; };
  }, [month, version]);

  const total = Number(overall) || 0;
  const allocated = expCats.reduce((a, c) => a + (Number(limits[c._id]) || 0), 0);
  const spent = data?.spentTotal || 0;
  const pct = total ? Math.round((spent / total) * 100) : 0;
  const left = total - spent;
  const dirty = !!data && norm(overall, limits) !== base;
  const isNow = month === thisMonth();
  const dim = daysInMonthOf(month);
  const todayN = isNow ? new Date().getDate() : dim;
  const daysLeft = isNow ? dim - todayN + 1 : null;
  const denom = Math.max(total, allocated, 1);
  const step = Math.max(10, Math.round(total / 200 / 10) * 10);
  const presets = cur === 'INR' ? [5000, 10000, 15000, 20000, 30000] : [200, 500, 1000, 2000, 3000];
  const lastSpent = last?.expense || 0;
  const canProject = isNow && todayN >= 5; // one or two days of data would make a silly projection
  const tone = !total ? 'none' : pct >= 100 ? 'broke' : pct >= 85 ? 'stress' : pct >= 60 ? 'ok' : 'chill';
  const mood = tone === 'none' ? 'chill' : tone;

  // spending pace: cumulative spend vs an even pace, plus where you land at this rate
  const pace = useMemo(() => {
    if (!data) return null;
    const daily = now?.daily || [];
    const avg = todayN ? spent / todayN : 0;
    let run = 0;
    const rows = Array.from({ length: dim }, (_, i) => {
      const d = i + 1;
      if (d <= todayN) run += daily[i]?.expense || 0;
      return {
        day: d,
        actual: d <= todayN ? Math.round(run) : null,
        ideal: total ? Math.round((total * d) / dim) : null,
        projected: canProject && d >= todayN ? Math.round(spent + avg * (d - todayN)) : null,
      };
    });
    return { rows, end: canProject ? Math.round(spent + avg * (dim - todayN)) : null };
  }, [data, now, total, spent, dim, todayN, canProject]);

  const setLimit = (id, v) => { setLimits((l) => ({ ...l, [id]: v })); setError(''); };

  const autoSplit = () => {
    const rows = (last?.byCategory || []).filter((r) => expCats.some((c) => c._id === r.category._id));
    const sum = rows.reduce((a, r) => a + r.total, 0);
    if (!total || !sum) return toast('Set a total budget and log some spending last month first', 'bad');
    const next = {};
    rows.forEach((r) => {
      const v = Math.round(((r.total / sum) * total * 0.9) / 10) * 10;
      if (v > 0) next[r.category._id] = String(v);
    });
    setLimits(next);
    setError('');
    toast('Split from last month, with a 10% buffer');
  };

  const save = async () => {
    if (total > 0 && allocated > total) return setError(`Your limits add up to ${fmt(allocated, cur)}, more than the ${fmt(total, cur)} budget`);
    setBusy(true);
    setError('');
    try {
      await api.put(`/budgets/${month}`, {
        overall: total,
        categories: Object.entries(limits).filter(([, v]) => Number(v) > 0).map(([category, v]) => ({ category, limit: Number(v) })),
      });
      toast('Budget saved');
      bump();
    } catch (err) { setError(errMsg(err)); }
    setBusy(false);
  };

  const reset = () => {
    const b = JSON.parse(base);
    setOverall(b.o ? String(b.o) : '');
    setLimits(Object.fromEntries(b.l.map(([k, v]) => [k, String(v)])));
    setError('');
  };

  const clearAll = async () => {
    try { await api.delete(`/budgets/${month}`); toast('Budget cleared'); bump(); } catch (err) { setError(errMsg(err)); }
  };

  const paceDiff = pace?.end != null && total ? pace.end - total : null;
  const axis = { fill: 'var(--muted)', fontSize: 11 };

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>budget</h1><p className="muted">set a cap, then stay under it</p></div>
        <MonthSwitch month={month} onChange={setMonth} />
      </header>

      {error && !data && <ErrorNote text={error} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          {data.inherited && <div className="notice info">Copied from your last budget. Hit save to keep it for this month.</div>}

          <section className={`plan-hero m-${tone}`}>
            <div className="ph-main">
              <span className="hero-label">total budget</span>
              <label className="cur-input big">
                <span>{sym}</span>
                <input inputMode="decimal" placeholder="0" value={overall} onChange={(e) => { setOverall(digits(e.target.value)); setError(''); }} aria-label="Total monthly budget" />
              </label>
              <div className="quick">
                {presets.map((p) => <button key={p} type="button" className="qbtn" onClick={() => setOverall(String(p))}>{fmt(p, cur, true)}</button>)}
                {lastSpent > 0 && (
                  <>
                    <button type="button" className="qbtn alt" onClick={() => setOverall(String(Math.round(lastSpent)))}>same as last month · {fmt(lastSpent, cur, true)}</button>
                    <button type="button" className="qbtn alt" onClick={() => setOverall(String(Math.round(lastSpent * 0.9)))}>10% less · {fmt(lastSpent * 0.9, cur, true)}</button>
                  </>
                )}
              </div>
            </div>
            <div className="ph-ring">
              <Ring pct={pct} size={156} stroke={16}><b className="ring-num">{pct}%</b><small>used</small></Ring>
            </div>
            <div className="ph-mascot">
              <p className="bubble">{dirty ? QUIP.dirty : QUIP[tone]}</p>
              <Mascot mood={mood} size={104} />
            </div>
            <div className="plan-stats">
              <div className="stat out"><small>spent</small><strong>{fmt(spent, cur)}</strong></div>
              <div className={`stat ${left >= 0 ? 'in' : 'out'}`}><small>{left >= 0 ? 'left' : 'over by'}</small><strong>{fmt(Math.abs(left), cur)}</strong></div>
              {isNow && total > 0 && left > 0 && <div className="stat keep"><small>per day</small><strong>{fmt(Math.floor(left / daysLeft), cur)}</strong></div>}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h3>Spending pace</h3>
              {paceDiff !== null ? (
                <span className={`pace-note ${paceDiff > 0 ? 'bad' : 'good'}`}>
                  at this rate: {fmt(pace.end, cur)} by month end · {paceDiff > 0 ? `${fmt(paceDiff, cur)} over` : `${fmt(-paceDiff, cur)} under`}
                </span>
              ) : (
                <span className="pace-note">{isNow ? (total ? 'projection starts on day 5, once there is enough data' : 'set a total budget to see your pace') : `final: ${fmt(spent, cur)}${total ? ` of ${fmt(total, cur)}` : ''}`}</span>
              )}
            </div>
            <ResponsiveContainer width="100%" height={210}>
              <ComposedChart data={pace.rows} margin={{ top: 8, right: 6, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="paceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" style={{ stopColor: '#7C5CFF', stopOpacity: 0.4 }} />
                    <stop offset="1" style={{ stopColor: '#7C5CFF', stopOpacity: 0 }} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 6" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} interval={4} tick={axis} />
                <YAxis tickLine={false} axisLine={false} tick={axis} tickFormatter={(v) => fmt(v, cur, true)} width={52} />
                <Tooltip contentStyle={tipStyle} itemStyle={{ color: 'var(--text)' }} labelFormatter={(d) => `Day ${d}`} formatter={(v, n) => [fmt(v, cur), n]} />
                <Line type="monotone" dataKey="ideal" name="Even pace" stroke="var(--muted)" strokeDasharray="5 5" strokeWidth={2} dot={false} connectNulls />
                <Line type="monotone" dataKey="projected" name="Projected" stroke="#FFA45C" strokeDasharray="2 5" strokeWidth={3} dot={false} connectNulls />
                <Area type="monotone" dataKey="actual" name="Spent so far" stroke="#7C5CFF" strokeWidth={3.5} fill="url(#paceFill)" dot={false} connectNulls />
              </ComposedChart>
            </ResponsiveContainer>
            <div className="alloc-legend">
              <span><i style={{ background: '#7C5CFF' }} />spent so far</span>
              <span><i style={{ background: 'var(--muted)' }} />even pace</span>
              {canProject && <span><i style={{ background: '#FFA45C' }} />projected</span>}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h3>Where it's going</h3>
              <span className={`pace-note ${total > 0 && allocated > total ? 'bad' : ''}`}>
                {fmt(allocated, cur)} planned{total > 0 ? (allocated > total ? ` · ${fmt(allocated - total, cur)} over budget` : ` · ${fmt(total - allocated, cur)} unassigned`) : ''}
              </span>
            </div>
            <div className="alloc" role="img" aria-label="How your budget is split between categories">
              {expCats.filter((c) => Number(limits[c._id]) > 0).map((c) => (
                <i key={c._id} title={`${c.name}: ${fmt(Number(limits[c._id]), cur)}`} style={{ width: `${(Number(limits[c._id]) / denom) * 100}%`, background: c.color }} />
              ))}
              {total > allocated && <i className="free" style={{ width: `${((total - allocated) / denom) * 100}%` }} />}
            </div>
            <div className="alloc-legend">
              {expCats.filter((c) => Number(limits[c._id]) > 0).map((c) => <span key={c._id}><i style={{ background: c.color }} />{c.name}</span>)}
              {total > allocated && <span><i className="free" />unassigned</span>}
            </div>
            <div className="tools">
              <button type="button" className="btn ghost small" onClick={autoSplit}>Auto-split from last month</button>
              <button type="button" className="btn ghost small" onClick={() => setLimits({})} disabled={allocated === 0}>Clear limits</button>
              {!data.inherited && data.overall > 0 && <button type="button" className="btn ghost small" onClick={clearAll}>Delete this budget</button>}
            </div>
          </section>

          <div className="env-grid">
            {expCats.map((c) => {
              const sp = data.spentByCategory[c._id] || 0;
              const lim = Number(limits[c._id]) || 0;
              const used = lim ? Math.round((sp / lim) * 100) : 0;
              const st = !lim ? 'none' : used >= 100 ? 'over' : used >= 80 ? 'warn' : 'ok';
              return (
                <article key={c._id} className="env" style={{ '--cat': c.color }}>
                  <div className="env-top">
                    <span className="tx-emoji">{c.emoji}</span>
                    <strong>{c.name}</strong>
                    <span className={`chip-status ${st}`}>{st === 'none' ? 'no limit' : st === 'over' ? 'over!' : st === 'warn' ? 'close' : 'chill'}</span>
                  </div>
                  <div className="env-mid">
                    <Ring pct={used} size={78} stroke={10}><b className="env-pct">{lim ? `${used}%` : '–'}</b></Ring>
                    <div className="env-fields">
                      <label className="cur-input">
                        <span>{sym}</span>
                        <input inputMode="decimal" placeholder="No limit" value={limits[c._id] ?? ''} onChange={(e) => setLimit(c._id, digits(e.target.value))} aria-label={`${c.name} limit`} />
                      </label>
                      <small className="muted">{fmt(sp, cur)} spent{lim > 0 ? (sp <= lim ? ` · ${fmt(lim - sp, cur)} left` : ` · ${fmt(sp - lim, cur)} over`) : ''}</small>
                    </div>
                  </div>
                  <input type="range" className="slider" min={0} max={Math.max(total, lim, 1000)} step={step} value={lim} disabled={!total && !lim} onChange={(e) => setLimit(c._id, e.target.value === '0' ? '' : e.target.value)} aria-label={`${c.name} limit slider`} />
                </article>
              );
            })}
          </div>

          {error && <div className="notice bad" role="alert">{error}</div>}
          <div className={`savebar ${dirty ? 'dirty' : ''}`}>
            <span>{dirty ? '✏️ unsaved changes' : '✅ all saved'}</span>
            <div className="row-gap">
              <button type="button" className="btn ghost small" onClick={reset} disabled={!dirty || busy}>Reset</button>
              <button type="button" className="btn primary small" onClick={save} disabled={!dirty || busy}>{busy ? 'Saving…' : 'Save budget'}</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import TxRow from '../components/TxRow';
import Mascot from '../components/Mascot';
import { Empty, ErrorNote, Jelly, Loading, MonthSwitch } from '../components/ui';
import { confetti } from '../confetti';
import { useCountUp } from '../hooks';
import { errMsg, fmt, thisMonth, todayStr } from '../utils';

export const tipStyle = { background: 'var(--surface)', border: '2px solid var(--edge)', borderRadius: 14, color: 'var(--text)', fontSize: 13, boxShadow: '3px 3px 0 var(--shadow)' };

const QUIPS = {
  chill: ['Wallet looks healthy. Keep it that way.', 'Nice pace. Future you says thanks.', 'Barely spent anything. Who even are you?'],
  ok: ['Past halfway. Skip one delivery order maybe?', 'Still fine, just watch the small stuff.', 'Those chai runs add up, you know.'],
  stress: ['Close to the limit. Close the shopping tabs.', 'Almost out. Free plans only for a bit.', 'Deep breath. Then cook at home.'],
  broke: ['Budget is gone. Free things only till next month.', 'We overshot. No judgment, just no more spending.', 'Over the limit. Reset tomorrow, you got this.'],
  none: ['No budget yet. Set one and I will keep watch.'],
};

const streakOf = (daily, month) => {
  if (month !== thisMonth()) return null;
  let i = new Date().getDate() - 1;
  let n = 0;
  while (i >= 0 && daily[i].expense === 0) { n++; i--; }
  return n;
};

export default function Dashboard() {
  const { user } = useAuth();
  const { version, openTx } = useApp();
  const [month, setMonth] = useState(thisMonth());
  const [s, setS] = useState(null);
  const [insights, setInsights] = useState([]);
  const [err, setErr] = useState('');
  const [retry, setRetry] = useState(0);
  const [wiggle, setWiggle] = useState(false);
  const cur = user.currency;

  useEffect(() => {
    let live = true;
    setErr('');
    const params = { month, today: todayStr() };
    Promise.all([api.get('/analytics/summary', { params }), api.get('/analytics/insights', { params })])
      .then(([a, b]) => { if (live) { setS(a.data); setInsights(b.data.items); } })
      .catch((e) => live && setErr(errMsg(e)));
    return () => { live = false; };
  }, [month, version, retry]);

  const hasBudget = !!s && s.budget.overall > 0;
  const mood = !s ? 'chill' : hasBudget ? (s.budget.pct >= 100 ? 'broke' : s.budget.pct >= 85 ? 'stress' : s.budget.pct >= 60 ? 'ok' : 'chill') : s.balance < 0 ? 'broke' : 'chill';
  const quip = useMemo(() => {
    const list = hasBudget || s?.balance < 0 ? QUIPS[mood] : QUIPS.none;
    return list[new Date().getDate() % list.length];
  }, [mood, hasBudget, s]);

  const bigNumber = useCountUp(hasBudget ? Math.abs(s.budget.remaining) : s ? s.balance : 0);
  const streak = s ? streakOf(s.daily, month) : null;
  const diff = s && s.prev.expense > 0 && s.expense > 0 ? Math.round(((s.expense - s.prev.expense) / s.prev.expense) * 100) : null;

  const poke = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    setWiggle(true);
    setTimeout(() => setWiggle(false), 700);
  };

  const ticker = s?.recent.map((t) => `${t.category?.emoji || ''} ${t.title || t.category?.name} ${t.type === 'income' ? '+' : '−'}${fmt(t.amount, cur)}`) || [];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>hey {user.name.split(' ')[0].toLowerCase()}!</h1>
          <p className="muted">here's how the month is going</p>
        </div>
        <MonthSwitch month={month} onChange={(m) => { setS(null); setMonth(m); }} />
      </header>

      {err && <ErrorNote text={err} onRetry={() => setRetry((r) => r + 1)} />}
      {!s && !err && <Loading />}
      {s && (
        <>
          {ticker.length > 0 && (
            <div className="ticker" aria-label="Latest transactions">
              <div className="ticker-track">
                {[0, 1].map((k) => <span key={k} aria-hidden={k === 1}>{ticker.map((t, i) => <b key={i}>{t}<i>✦</i></b>)}</span>)}
              </div>
            </div>
          )}

          <section className={`hero m-${hasBudget ? mood : s.balance < 0 ? 'broke' : 'none'}`}>
            <div className="hero-body">
              <div className="hero-top">
                <span className="hero-label">{hasBudget ? (s.budget.remaining >= 0 ? 'left to spend' : 'over budget by') : 'balance this month'}</span>
                {hasBudget && s.budget.dailyAllowance !== null && s.budget.remaining > 0 && (
                  <span className="tape">{fmt(s.budget.dailyAllowance, cur)} a day for {s.budget.daysLeft} more days</span>
                )}
              </div>
              <div className="hero-num">{fmt(bigNumber, cur)}</div>
              {hasBudget ? (
                <>
                  <Jelly pct={s.budget.pct} label="Budget used" />
                  <div className="hero-foot"><span>{fmt(s.expense, cur)} spent</span><span>{s.budget.pct}% of {fmt(s.budget.overall, cur)}</span></div>
                </>
              ) : (
                <p className="hero-cta">No budget set for this month. <Link to="/budget">Set one</Link> to get a daily allowance.</p>
              )}
            </div>
            <div className="hero-mascot">
              <p className="bubble">{quip}</p>
              <button className={`mascot-btn ${wiggle ? 'wiggle' : ''}`} onClick={poke} aria-label="Poke Chilly for a surprise">
                <Mascot mood={mood} size={140} />
              </button>
            </div>
          </section>

          <section className="trio">
            <div className="stat in"><small>earned</small><strong>{fmt(s.income, cur)}</strong></div>
            <div className="stat out"><small>spent</small><strong>{fmt(s.expense, cur)}</strong></div>
            <div className="stat keep"><small>kept</small><strong>{s.savingsRate === null ? '–' : `${s.savingsRate}%`}</strong></div>
          </section>

          {(streak !== null || diff !== null) && (
            <div className="badges">
              {streak !== null && (streak >= 2
                ? <span className="pill fire">🔥 {streak} no-spend days in a row</span>
                : <span className="pill">🧊 no-spend streak: {streak}. Start today?</span>)}
              {diff !== null && <span className={`pill ${diff > 0 ? 'bad' : 'good'}`}>{diff > 0 ? '📈' : '📉'} {Math.abs(diff)}% {diff > 0 ? 'more' : 'less'} than last month</span>}
            </div>
          )}

          {s.income === 0 && s.expense === 0 ? (
            <Empty emoji="🌱" title="Nothing logged this month" text="Add your first spend or income and the charts will fill in." action={<button className="btn primary" onClick={() => openTx()}>Add transaction</button>} />
          ) : (
            <div className="grid2">
              <section className="card">
                <h3>Where it went</h3>
                {s.byCategory.length === 0 ? <p className="muted">No spending yet.</p> : (
                  <div className="donut-wrap">
                    <div className="donut">
                      <ResponsiveContainer width="100%" height={190}>
                        <PieChart>
                          <Pie data={s.byCategory} dataKey="total" nameKey="category.name" innerRadius={50} outerRadius={85} paddingAngle={2} stroke="#1B1035" strokeWidth={2.5}>
                            {s.byCategory.map((c, i) => <Cell key={i} fill={c.category.color} />)}
                          </Pie>
                          <Tooltip contentStyle={tipStyle} itemStyle={{ color: 'var(--text)' }} formatter={(v, _n, p) => [fmt(v, cur), p.payload.category.name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="legend">
                      {s.byCategory.slice(0, 5).map((c) => (
                        <li key={c.category.name}><i style={{ background: c.category.color }} />{c.category.emoji} {c.category.name}<b>{c.share}%</b></li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
              <section className="card">
                <h3>Day by day</h3>
                <ResponsiveContainer width="100%" height={190}>
                  <BarChart data={s.daily} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="day" tickLine={false} axisLine={false} interval={4} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                    <Tooltip cursor={{ fill: 'var(--surface-2)' }} contentStyle={tipStyle} itemStyle={{ color: 'var(--text)' }} labelFormatter={(d) => `Day ${d}`} formatter={(v) => [fmt(v, cur), 'Spent']} />
                    <Bar dataKey="expense" fill="#FF8AC8" stroke="#1B1035" strokeWidth={2} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </section>
            </div>
          )}

          <div className="grid2">
            <section className="card">
              <h3>Vibe check</h3>
              <ul className="insights">
                {insights.map((i, k) => <li key={k} className={i.tone}>{i.text}</li>)}
              </ul>
            </section>
            <section className="card">
              <div className="card-head"><h3>Latest</h3><Link to="/activity">See all</Link></div>
              {s.recent.length === 0 ? <p className="muted">Your latest transactions show up here.</p> : (
                <div className="tx-list">{s.recent.map((t) => <TxRow key={t._id} tx={t} onClick={openTx} />)}</div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

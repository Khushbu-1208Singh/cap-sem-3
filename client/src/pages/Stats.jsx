import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Icon from '../components/Icon';
import { Empty, ErrorNote, Loading, MonthSwitch } from '../components/ui';
import { tipStyle } from './Dashboard';
import { errMsg, fmt, monthLabel, thisMonth, todayStr } from '../utils';

export default function Stats() {
  const { user } = useAuth();
  const { version, toast } = useApp();
  const [month, setMonth] = useState(thisMonth());
  const [s, setS] = useState(null);
  const [trend, setTrend] = useState(null);
  const [err, setErr] = useState('');
  const cur = user.currency;

  useEffect(() => {
    let live = true;
    setErr('');
    Promise.all([
      api.get('/analytics/summary', { params: { month, today: todayStr() } }),
      api.get('/analytics/trends', { params: { month, months: 6 } }),
    ]).then(([a, b]) => { if (live) { setS(a.data); setTrend(b.data.items); } })
      .catch((e) => live && setErr(errMsg(e)));
    return () => { live = false; };
  }, [month, version]);

  const downloadMonth = async () => {
    try {
      const r = await api.get('/transactions/export', { params: { month }, responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      Object.assign(document.createElement('a'), { href: url, download: `chillar-${month}.csv` }).click();
      URL.revokeObjectURL(url);
    } catch (e) { toast(errMsg(e), 'bad'); }
  };

  const axis = { fill: 'var(--muted)', fontSize: 11 };

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>stats</h1><p className="muted">patterns, trends and your monthly report</p></div>
        <MonthSwitch month={month} onChange={(m) => { setS(null); setMonth(m); }} />
      </header>
      {err && <ErrorNote text={err} />}
      {(!s || !trend) && !err && <Loading />}
      {s && trend && (
        <>
          <div className="grid2">
            <section className="card">
              <h3>Spending by category</h3>
              {s.byCategory.length === 0 ? <Empty emoji="📉" title="No spending this month" /> : (
                <>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={s.byCategory} dataKey="total" nameKey="category.name" outerRadius={90} innerRadius={50} paddingAngle={2} stroke="#1B1035" strokeWidth={2.5}>
                        {s.byCategory.map((c, i) => <Cell key={i} fill={c.category.color} />)}
                      </Pie>
                      <Tooltip contentStyle={tipStyle} itemStyle={{ color: 'var(--text)' }} formatter={(v, _n, p) => [fmt(v, cur), p.payload.category.name]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <ul className="ranked">
                    {s.byCategory.map((c) => (
                      <li key={c.category.name}>
                        <span>{c.category.emoji} {c.category.name}</span>
                        <span className="bar"><i style={{ width: `${c.share}%`, background: c.category.color }} /></span>
                        <b>{fmt(c.total, cur)}</b>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
            <section className="card">
              <h3>Last 6 months</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trend.map((t) => ({ ...t, name: monthLabel(t.month, true) }))} margin={{ top: 8, right: 0, left: -10, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={axis} />
                  <YAxis tickLine={false} axisLine={false} tick={axis} tickFormatter={(v) => fmt(v, cur, true)} width={56} />
                  <Tooltip cursor={{ fill: 'var(--surface-2)' }} contentStyle={tipStyle} itemStyle={{ color: 'var(--text)' }} formatter={(v, n) => [fmt(v, cur), n]} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'var(--muted)' }} />
                  <Bar dataKey="income" name="Earned" fill="#7CF0C4" stroke="#1B1035" strokeWidth={2} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Spent" fill="#FF8AC8" stroke="#1B1035" strokeWidth={2} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>
          </div>

          <section className="card report" id="report">
            <div className="card-head">
              <h3>Report: {monthLabel(month)}</h3>
              <div className="no-print row-gap">
                <button className="btn ghost small" onClick={downloadMonth}><Icon name="download" size={16} /> CSV</button>
                <button className="btn ghost small" onClick={() => window.print()}><Icon name="print" size={16} /> Print</button>
              </div>
            </div>
            <div className="trio slim">
              <div className="stat in"><small>earned</small><strong>{fmt(s.income, cur)}</strong></div>
              <div className="stat out"><small>spent</small><strong>{fmt(s.expense, cur)}</strong></div>
              <div className="stat"><small>net</small><strong>{fmt(s.balance, cur)}</strong></div>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Month</th><th>Earned</th><th>Spent</th><th>Saved</th></tr></thead>
                <tbody>
                  {[...trend].reverse().map((t) => (
                    <tr key={t.month}><td>{monthLabel(t.month)}</td><td>{fmt(t.income, cur)}</td><td>{fmt(t.expense, cur)}</td><td className={t.saved < 0 ? 'neg' : 'pos'}>{fmt(t.saved, cur)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            {s.prev.expense > 0 && <p className="muted small-text">Last month you spent {fmt(s.prev.expense, cur)} and earned {fmt(s.prev.income, cur)}.</p>}
          </section>
        </>
      )}
    </div>
  );
}

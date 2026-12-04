import { useEffect, useMemo, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import TxRow from '../components/TxRow';
import Icon from '../components/Icon';
import { Empty, ErrorNote, Loading, Segmented } from '../components/ui';
import { dayLabel, errMsg, fmt, isoDay, thisMonth } from '../utils';

const DEFAULTS = { q: '', type: '', category: '', month: thisMonth(), sort: 'newest', method: '' };

export default function Transactions() {
  const { user } = useAuth();
  const { categories, version, openTx, toast } = useApp();
  const [f, setF] = useState(DEFAULTS);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const cur = user.currency;

  // wait for the user to stop typing before searching
  useEffect(() => {
    const t = setTimeout(() => { setF((x) => ({ ...x, q })); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const params = useMemo(() => {
    const p = { ...f };
    Object.keys(p).forEach((k) => !p[k] && delete p[k]);
    return p;
  }, [f]);

  useEffect(() => {
    let live = true;
    setErr('');
    api.get('/transactions', { params: { ...params, page, limit: 20 } })
      .then((r) => live && setData(r.data))
      .catch((e) => live && setErr(errMsg(e)));
    return () => { live = false; };
  }, [params, page, version]);

  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target ? e.target.value : e })); setPage(1); };

  const exportCsv = async () => {
    try {
      const r = await api.get('/transactions/export', { params, responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = Object.assign(document.createElement('a'), { href: url, download: 'chillar-transactions.csv' });
      a.click();
      URL.revokeObjectURL(url);
      toast('CSV downloaded');
    } catch (e) { toast(errMsg(e), 'bad'); }
  };

  const grouped = useMemo(() => {
    const g = [];
    (data?.items || []).forEach((t) => {
      const d = isoDay(t.date);
      const last = g[g.length - 1];
      if (last?.day === d) last.items.push(t);
      else g.push({ day: d, items: [t] });
    });
    return g;
  }, [data]);

  const reset = () => { setF(DEFAULTS); setQ(''); setPage(1); };
  const filtered = f.q || f.type || f.category || f.method || f.month !== DEFAULTS.month;

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>activity</h1><p className="muted">every rupee, in order</p></div>
        <button className="btn ghost" onClick={exportCsv}><Icon name="download" size={18} /> Export CSV</button>
      </header>

      <section className="filters">
        <div className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" aria-label="Search transactions" /></div>
        <Segmented name="Type" value={f.type} onChange={set('type')} options={[{ value: '', label: 'All' }, { value: 'expense', label: 'Spent' }, { value: 'income', label: 'Earned' }]} />
        <div className="filter-row">
          <input type="month" value={f.month} onChange={set('month')} aria-label="Month" />
          <select value={f.category} onChange={set('category')} aria-label="Category">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.emoji} {c.name} ({c.type === 'income' ? 'in' : 'out'})</option>)}
          </select>
          <select value={f.method} onChange={set('method')} aria-label="Payment method">
            <option value="">Any method</option><option value="upi">UPI</option><option value="card">Card</option><option value="cash">Cash</option><option value="bank">Bank</option>
          </select>
          <select value={f.sort} onChange={set('sort')} aria-label="Sort">
            <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="high">Highest</option><option value="low">Lowest</option>
          </select>
        </div>
        {filtered && <button className="link-btn" onClick={reset}>Clear filters</button>}
      </section>

      {err && <ErrorNote text={err} />}
      {!data && !err && <Loading />}
      {data && (
        <>
          <div className="trio slim">
            <div className="stat in"><small>earned</small><strong>{fmt(data.totals.income, cur)}</strong></div>
            <div className="stat out"><small>spent</small><strong>{fmt(data.totals.expense, cur)}</strong></div>
            <div className="stat"><small>results</small><strong>{data.total}</strong></div>
          </div>
          {data.items.length === 0 ? (
            <Empty emoji="🔍" title={filtered ? 'Nothing matches' : 'No transactions yet'} text={filtered ? 'Try different filters, or clear them.' : 'Add one and it shows up here.'} action={filtered ? <button className="btn ghost" onClick={reset}>Clear filters</button> : <button className="btn primary" onClick={() => openTx()}>Add transaction</button>} />
          ) : (
            <div className="groups">
              {grouped.map((g) => (
                <section key={g.day}>
                  <h4 className="day">{dayLabel(g.day)}</h4>
                  <div className="tx-list card flush">{g.items.map((t) => <TxRow key={t._id} tx={t} onClick={openTx} showDate={false} />)}</div>
                </section>
              ))}
            </div>
          )}
          {data.pages > 1 && (
            <div className="pager">
              <button className="btn ghost small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {data.page} of {data.pages}</span>
              <button className="btn ghost small" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

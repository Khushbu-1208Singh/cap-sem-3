import { useEffect, useMemo, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Modal from '../components/Modal';
import Icon from '../components/Icon';
import { Empty, ErrorNote, Field, Loading, Segmented } from '../components/ui';
import { errMsg, fmt, isoDay, todayStr } from '../utils';

function RepeatForm({ item, onClose, onSaved }) {
  const { categories } = useApp();
  const [type, setType] = useState(item?.type || 'expense');
  const [title, setTitle] = useState(item?.title || '');
  const [amount, setAmount] = useState(item?.amount ? String(item.amount) : '');
  const [category, setCategory] = useState(item?.category?._id || '');
  const [frequency, setFrequency] = useState(item?.frequency || 'monthly');
  const [nextDate, setNextDate] = useState(item?.nextDate ? isoDay(item.nextDate) : todayStr());
  const [method, setMethod] = useState(item?.method || 'upi');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const cats = useMemo(() => categories.filter((c) => c.type === type), [categories, type]);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!title.trim()) er.title = 'Give it a name';
    if (!(Number(amount) > 0)) er.amount = 'Enter an amount above 0';
    if (!category) er.category = 'Pick a category';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const body = { type, title: title.trim(), amount: Number(amount), category, frequency, nextDate, method, active: item?.active ?? true };
      if (item) await api.put(`/recurring/${item._id}`, body); else await api.post('/recurring', body);
      onSaved(item ? 'Repeat updated' : 'Repeat added');
    } catch (err) { setErrors({ form: errMsg(err) }); setBusy(false); }
  };

  return (
    <Modal title={item ? 'Edit repeat' : 'New repeat'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Segmented name="Type" value={type} onChange={(v) => { setType(v); setCategory(''); }} options={[{ value: 'expense', label: 'Spent' }, { value: 'income', label: 'Earned' }]} />
        <Field label="Name" error={errors.title}><input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Netflix, rent, pocket money…" /></Field>
        <div className="row2">
          <Field label="Amount" error={errors.amount}><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="199" /></Field>
          <Field label="How often"><select value={frequency} onChange={(e) => setFrequency(e.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></Field>
        </div>
        <div className="field">
          <span className="field-label">Category</span>
          <div className="chips">{cats.map((c) => (
            <button type="button" key={c._id} className={`chip ${category === c._id ? 'on' : ''}`} style={category === c._id ? { '--cat': c.color } : undefined} onClick={() => setCategory(c._id)}>{c.emoji} {c.name}</button>
          ))}</div>
          {errors.category && <span className="field-error" role="alert">{errors.category}</span>}
        </div>
        <div className="row2">
          <Field label="Next date" hint="A past date adds the missed ones now"><input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} /></Field>
          <Field label="Paid with"><select value={method} onChange={(e) => setMethod(e.target.value)}><option value="upi">UPI</option><option value="card">Card</option><option value="cash">Cash</option><option value="bank">Bank</option></select></Field>
        </div>
        {errors.form && <div className="notice bad">{errors.form}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save repeat'}</button>
      </form>
    </Modal>
  );
}

export default function Repeats() {
  const { user } = useAuth();
  const { toast, bump } = useApp();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(null);
  const load = () => api.get('/recurring').then((r) => setItems(r.data.items)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const toggle = async (r) => {
    try {
      await api.put(`/recurring/${r._id}`, { type: r.type, title: r.title, amount: r.amount, category: r.category._id, frequency: r.frequency, nextDate: isoDay(r.nextDate), method: r.method, active: !r.active });
      toast(r.active ? 'Paused' : 'Resumed');
      load();
    } catch (e) { toast(errMsg(e), 'bad'); }
  };
  const del = async (r) => {
    if (!window.confirm(`Delete "${r.title}"? Past transactions stay.`)) return;
    try { await api.delete(`/recurring/${r._id}`); toast('Repeat deleted'); load(); } catch (e) { toast(errMsg(e), 'bad'); }
  };

  return (
    <div className="page narrow">
      <header className="page-head">
        <div><h1>repeats</h1><p className="muted">subscriptions, rent and pocket money, logged for you</p></div>
        <button className="btn primary" onClick={() => setForm({})}><Icon name="plus" size={18} /> New repeat</button>
      </header>
      {err && <ErrorNote text={err} />}
      {!items && !err && <Loading />}
      {items && items.length === 0 && <Empty emoji="🔁" title="Nothing repeats yet" text="Add things like Spotify or rent once and Chillar logs them on time." action={<button className="btn primary" onClick={() => setForm({})}>Add a repeat</button>} />}
      {items && items.length > 0 && (
        <div className="tx-list card flush">
          {items.map((r) => (
            <div key={r._id} className={`repeat ${r.active ? '' : 'paused'}`}>
              <span className="tx-emoji" style={{ '--cat': r.category?.color }}>{r.category?.emoji}</span>
              <span className="tx-main"><strong>{r.title}</strong><small>{r.frequency} • {r.active ? `next ${isoDay(r.nextDate)}` : 'paused'}</small></span>
              <span className={`tx-amt ${r.type}`}>{r.type === 'income' ? '+' : '−'}{fmt(r.amount, user.currency)}</span>
              <span className="row-gap">
                <button className="btn ghost small" onClick={() => toggle(r)}>{r.active ? 'Pause' : 'Resume'}</button>
                <button className="icon-btn" onClick={() => setForm(r)} aria-label={`Edit ${r.title}`}><Icon name="edit" size={16} /></button>
                <button className="icon-btn" onClick={() => del(r)} aria-label={`Delete ${r.title}`}><Icon name="trash" size={16} /></button>
              </span>
            </div>
          ))}
        </div>
      )}
      {form && <RepeatForm item={form._id ? form : null} onClose={() => setForm(null)} onSaved={(m) => { toast(m); setForm(null); load(); bump(); }} />}
    </div>
  );
}

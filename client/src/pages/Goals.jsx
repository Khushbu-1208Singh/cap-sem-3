import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Modal from '../components/Modal';
import Icon from '../components/Icon';
import { EmojiPick, Empty, ErrorNote, Field, Jelly, Loading } from '../components/ui';
import { errMsg, fmt, isoDay } from '../utils';
import { confetti } from '../confetti';

function GoalForm({ goal, onClose, onSaved }) {
  const [name, setName] = useState(goal?.name || '');
  const [emoji, setEmoji] = useState(goal?.emoji || '🎯');
  const [target, setTarget] = useState(goal?.target ? String(goal.target) : '');
  const [deadline, setDeadline] = useState(goal?.deadline ? isoDay(goal.deadline) : '');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!name.trim()) er.name = 'Name your goal';
    if (!(Number(target) >= 1)) er.target = 'Target must be at least 1';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const body = { name: name.trim(), emoji, target: Number(target), deadline: deadline || undefined };
      if (goal) await api.put(`/goals/${goal._id}`, body); else await api.post('/goals', body);
      onSaved(goal ? 'Goal updated' : 'Goal created');
    } catch (err) { setErrors({ form: errMsg(err) }); setBusy(false); }
  };

  return (
    <Modal title={goal ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="What are you saving for?" error={errors.name}><input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Goa trip" /></Field>
        <div className="field"><span className="field-label">Pick an emoji</span><EmojiPick value={emoji} onChange={setEmoji} /></div>
        <div className="row2">
          <Field label="Target amount" error={errors.target}><input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="20000" /></Field>
          <Field label="Deadline (optional)"><input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
        </div>
        {errors.form && <div className="notice bad">{errors.form}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : goal ? 'Save goal' : 'Create goal'}</button>
      </form>
    </Modal>
  );
}

function GoalCard({ g, cur, onEdit, onChanged, toast }) {
  const [amt, setAmt] = useState('');
  const [confirm, setConfirm] = useState(false);
  const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
  const done = g.saved >= g.target;
  const days = g.deadline ? Math.ceil((new Date(g.deadline) - Date.now()) / 86400000) : null;

  const move = async (sign) => {
    const n = Number(amt);
    if (!(n > 0)) return toast('Enter an amount above 0', 'bad');
    try {
      await api.post(`/goals/${g._id}/contribute`, { amount: sign * n });
      setAmt('');
      if (sign > 0 && g.saved < g.target && g.saved + n >= g.target) { confetti(); toast('Goal reached! 🎉'); }
      else toast(sign > 0 ? `Added ${fmt(n, cur)}` : `Took out ${fmt(n, cur)}`);
      onChanged();
    } catch (e) { toast(errMsg(e), 'bad'); }
  };
  const del = async () => {
    try { await api.delete(`/goals/${g._id}`); toast('Goal deleted'); onChanged(); } catch (e) { toast(errMsg(e), 'bad'); }
  };

  return (
    <article className={`card goal ${done ? 'done' : ''}`}>
      <div className="goal-head">
        <span className="goal-emoji">{g.emoji}</span>
        <div><h3>{g.name}</h3><small className="muted">{done ? 'Goal reached' : days === null ? 'No deadline' : days >= 0 ? `${days} days left` : `${-days} days past deadline`}</small></div>
        <div className="row-gap">
          <button className="icon-btn" onClick={() => onEdit(g)} aria-label={`Edit ${g.name}`}><Icon name="edit" size={16} /></button>
          {confirm ? <button className="btn danger small" onClick={del}>Delete?</button> : <button className="icon-btn" onClick={() => setConfirm(true)} aria-label={`Delete ${g.name}`}><Icon name="trash" size={16} /></button>}
        </div>
      </div>
      <div className="goal-num"><strong>{fmt(g.saved, cur)}</strong><span>of {fmt(g.target, cur)} • {pct}%</span></div>
      <Jelly pct={pct} label={`${g.name} progress`} over={false} />
      <div className="goal-add">
        <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="Amount" aria-label={`Amount for ${g.name}`} />
        <button className="btn primary small" onClick={() => move(1)}>Add</button>
        <button className="btn ghost small" onClick={() => move(-1)}>Take out</button>
      </div>
    </article>
  );
}

export default function Goals() {
  const { user } = useAuth();
  const { toast } = useApp();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(null);
  const load = () => api.get('/goals').then((r) => setItems(r.data.items)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>goals</h1><p className="muted">save up for the stuff you actually want</p></div>
        <button className="btn primary" onClick={() => setForm({})}><Icon name="plus" size={18} /> New goal</button>
      </header>
      {err && <ErrorNote text={err} />}
      {!items && !err && <Loading />}
      {items && items.length === 0 && <Empty emoji="🏖️" title="No goals yet" text="Pick something to save for and add money whenever you can." action={<button className="btn primary" onClick={() => setForm({})}>Create a goal</button>} />}
      {items && items.length > 0 && <div className="goal-grid">{items.map((g) => <GoalCard key={g._id} g={g} cur={user.currency} onEdit={setForm} onChanged={load} toast={toast} />)}</div>}
      {form && <GoalForm goal={form._id ? form : null} onClose={() => setForm(null)} onSaved={(m) => { toast(m); setForm(null); load(); }} />}
    </div>
  );
}

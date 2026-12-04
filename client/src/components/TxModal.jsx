import { useMemo, useState } from 'react';
import api from '../api';
import Modal from './Modal';
import { Field, Segmented } from './ui';
import { useApp } from '../context/AppContext';
import { errMsg, isoDay, todayStr } from '../utils';
import { confetti } from '../confetti';

export default function TxModal() {
  const { txModal: tx, closeTx, categories, bump, toast } = useApp();
  const editing = !!tx?._id;
  const [type, setType] = useState(tx?.type || 'expense');
  const [amount, setAmount] = useState(tx?.amount ? String(tx.amount) : '');
  const [category, setCategory] = useState(tx?.category?._id || '');
  const [title, setTitle] = useState(editing ? tx.title : '');
  const [date, setDate] = useState(tx?.date ? isoDay(tx.date) : todayStr());
  const [method, setMethod] = useState(tx?.method || 'upi');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  const cats = useMemo(() => categories.filter((c) => c.type === type), [categories, type]);

  const validate = () => {
    const e = {};
    const n = Number(amount);
    if (!amount || isNaN(n) || n <= 0) e.amount = 'Enter an amount above 0';
    else if (n > 1e9) e.amount = 'That amount is too large';
    if (!category) e.category = 'Pick a category';
    if (!date) e.date = 'Pick a date';
    if (title.length > 80) e.title = 'Keep the note under 80 characters';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const body = { type, amount: Number(amount), category, title: title.trim(), date, method };
      if (editing) await api.put(`/transactions/${tx._id}`, body);
      else await api.post('/transactions', body);
      toast(editing ? 'Transaction updated' : type === 'income' ? 'Money in! 🎉' : 'Expense added');
      if (type === 'income' && !editing) confetti();
      bump();
      closeTx();
    } catch (err) {
      setErrors({ form: errMsg(err) });
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/transactions/${tx._id}`);
      toast('Transaction deleted');
      bump();
      closeTx();
    } catch (err) {
      setErrors({ form: errMsg(err) });
      setBusy(false);
    }
  };

  return (
    <Modal title={editing ? 'Edit transaction' : 'Add transaction'} onClose={closeTx}>
      <form onSubmit={submit} noValidate className="form">
        <Segmented name="Type" value={type} onChange={(v) => { setType(v); setCategory(''); }} options={[{ value: 'expense', label: 'Spent' }, { value: 'income', label: 'Earned' }]} />
        <Field label="Amount" error={errors.amount}>
          <input className="amount-input" inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} autoFocus />
        </Field>
        <div className="field">
          <span className="field-label">Category</span>
          <div className="chips">
            {cats.map((c) => (
              <button type="button" key={c._id} className={`chip ${category === c._id ? 'on' : ''}`} style={category === c._id ? { '--cat': c.color } : undefined} onClick={() => setCategory(c._id)}>
                {c.emoji} {c.name}
              </button>
            ))}
          </div>
          {errors.category && <span className="field-error" role="alert">{errors.category}</span>}
        </div>
        <Field label="Note (optional)" error={errors.title}>
          <input value={title} maxLength={80} placeholder="What was it for?" onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <div className="row2">
          <Field label="Date" error={errors.date}>
            <input type="date" value={date} max="2100-12-31" onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Paid with">
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="upi">UPI</option><option value="card">Card</option><option value="cash">Cash</option><option value="bank">Bank</option>
            </select>
          </Field>
        </div>
        {errors.form && <div className="notice bad">{errors.form}</div>}
        <div className="form-actions">
          {editing && (
            confirmDel
              ? <button type="button" className="btn danger" disabled={busy} onClick={remove}>Yes, delete it</button>
              : <button type="button" className="btn ghost" onClick={() => setConfirmDel(true)}>Delete</button>
          )}
          <button className="btn primary grow" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add transaction'}</button>
        </div>
      </form>
    </Modal>
  );
}

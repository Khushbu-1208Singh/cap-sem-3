import { useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Modal from '../components/Modal';
import Icon from '../components/Icon';
import { ColorPick, EmojiPick, Field, Segmented } from '../components/ui';
import { errMsg } from '../utils';

function CategoryForm({ cat, onClose, onSaved }) {
  const [name, setName] = useState(cat?.name || '');
  const [type, setType] = useState(cat?.type || 'expense');
  const [emoji, setEmoji] = useState(cat?.emoji || '✨');
  const [color, setColor] = useState(cat?.color || '#9B8CFF');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Give the category a name');
    setBusy(true);
    try {
      const body = { name: name.trim(), type, emoji, color };
      if (cat) await api.put(`/categories/${cat._id}`, body); else await api.post('/categories', body);
      onSaved(cat ? 'Category updated' : 'Category added');
    } catch (err) { setError(errMsg(err)); setBusy(false); }
  };

  return (
    <Modal title={cat ? 'Edit category' : 'New category'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Segmented name="Type" value={type} onChange={setType} options={[{ value: 'expense', label: 'Spent' }, { value: 'income', label: 'Earned' }]} />
        <Field label="Name"><input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Coffee" /></Field>
        <div className="field"><span className="field-label">Emoji</span><EmojiPick value={emoji} onChange={setEmoji} /></div>
        <div className="field"><span className="field-label">Color</span><ColorPick value={color} onChange={setColor} /></div>
        {error && <div className="notice bad" role="alert">{error}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save category'}</button>
      </form>
    </Modal>
  );
}

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const { categories, loadCategories, toast } = useApp();
  const [name, setName] = useState(user.name);
  const [currency, setCurrency] = useState(user.currency);
  const [profileErr, setProfileErr] = useState('');
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwErr, setPwErr] = useState('');
  const [catForm, setCatForm] = useState(null);
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light');

  const saveProfile = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setProfileErr('Name must be at least 2 characters');
    try {
      const r = await api.put('/auth/me', { name: name.trim(), currency });
      setUser(r.data.user);
      setProfileErr('');
      toast('Profile saved');
    } catch (err) { setProfileErr(errMsg(err)); }
  };

  const savePw = async (e) => {
    e.preventDefault();
    if (pw.next.length < 6) return setPwErr('New password needs at least 6 characters');
    try {
      await api.put('/auth/password', pw);
      setPw({ current: '', next: '' });
      setPwErr('');
      toast('Password updated');
    } catch (err) { setPwErr(errMsg(err)); }
  };

  const setThemeTo = (t) => {
    setTheme(t);
    document.documentElement.dataset.theme = t;
    localStorage.setItem('chillar_theme', t);
  };

  const delCat = async (c) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    try { await api.delete(`/categories/${c._id}`); await loadCategories(); toast('Category deleted'); } catch (err) { toast(errMsg(err), 'bad'); }
  };

  const CatList = ({ type, title }) => (
    <div>
      <h4 className="day">{title}</h4>
      <ul className="cat-list">
        {categories.filter((c) => c.type === type).map((c) => (
          <li key={c._id}>
            <span className="tx-emoji sm" style={{ '--cat': c.color }}>{c.emoji}</span><span>{c.name}</span>
            <button className="icon-btn" onClick={() => setCatForm(c)} aria-label={`Edit ${c.name}`}><Icon name="edit" size={15} /></button>
            <button className="icon-btn" onClick={() => delCat(c)} aria-label={`Delete ${c.name}`}><Icon name="trash" size={15} /></button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="page narrow">
      <header className="page-head"><div><h1>settings</h1><p className="muted">{user.email}</p></div></header>

      <form className="card form" onSubmit={saveProfile} noValidate>
        <h3>Profile</h3>
        <Field label="Name" error={profileErr}><input value={name} maxLength={50} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Currency"><select value={currency} onChange={(e) => setCurrency(e.target.value)}><option value="INR">₹ Indian rupee</option><option value="USD">$ US dollar</option><option value="EUR">€ Euro</option><option value="GBP">£ Pound</option></select></Field>
        <button className="btn primary">Save profile</button>
      </form>

      <section className="card form">
        <h3>Look</h3>
        <Segmented name="Theme" value={theme} onChange={setThemeTo} options={[{ value: 'light', label: 'Candy (light)' }, { value: 'dark', label: 'Midnight (dark)' }]} />
      </section>

      <section className="card form">
        <div className="card-head"><h3>Categories</h3><button className="btn ghost small" onClick={() => setCatForm({})}><Icon name="plus" size={16} /> Add</button></div>
        <div className="grid2"><CatList type="expense" title="Spending" /><CatList type="income" title="Income" /></div>
      </section>

      <form className="card form" onSubmit={savePw} noValidate>
        <h3>Password</h3>
        <Field label="Current password"><input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
        <Field label="New password" error={pwErr}><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
        <button className="btn primary">Change password</button>
      </form>

      <button className="btn ghost" onClick={logout}><Icon name="logout" size={18} /> Log out</button>
      {catForm && <CategoryForm cat={catForm._id ? catForm : null} onClose={() => setCatForm(null)} onSaved={async (m) => { await loadCategories(); toast(m); setCatForm(null); }} />}
    </div>
  );
}

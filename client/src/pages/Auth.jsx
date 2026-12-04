import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Field } from '../components/ui';
import { Logo } from '../components/Layout';
import Icon from '../components/Icon';
import Mascot from '../components/Mascot';
import { errMsg } from '../utils';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WORDS = ['went.', 'goes.', 'grows.'];
const BUBBLES = {
  idle: 'psst, that was your 4th chai today',
  name: 'hi! what should I call you?',
  email: 'nice email. looks legit.',
  password: 'eyes closed. promise.',
};

export default function Auth({ mode }) {
  const signup = mode === 'signup';
  const { login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [field, setField] = useState(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [w, setW] = useState(0);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const focus = (k) => ({ onFocus: () => setField(k), onBlur: () => setField(null) });

  useEffect(() => {
    const i = setInterval(() => setW((x) => (x + 1) % WORDS.length), 2400);
    return () => clearInterval(i);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (signup && form.name.trim().length < 2) er.name = 'Add your name (2+ characters)';
    if (!EMAIL.test(form.email)) er.email = 'Enter a valid email';
    if (form.password.length < 6) er.password = 'Password needs at least 6 characters';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      if (signup) await register(form.name.trim(), form.email.trim(), form.password);
      else await login(form.email.trim(), form.password);
    } catch (err) {
      setErrors({ form: errMsg(err) });
      setBusy(false);
    }
  };

  const shy = field === 'password' && !show;
  const mood = errors.form ? 'stress' : 'chill';

  return (
    <div className="auth" onMouseMove={(e) => setLook({ x: (e.clientX / window.innerWidth - 0.5) * 9, y: (e.clientY / window.innerHeight - 0.5) * 6 })}>
      <section className="auth-art" aria-hidden="true">
        <Logo />
        <h1>Know where your money <span key={w} className="swap">{WORDS[w]}</span></h1>
        <p>Log what you spend, set a budget, and let Chilly keep you honest.</p>
        <div className="stickers">
          <div className="floaters"><span>🪙</span><span>✨</span><span>💸</span><span>🍜</span><span>🎧</span></div>
          <div className="auth-mascot">
            <p className="bubble">{errors.form ? 'oops. check those details?' : BUBBLES[field || 'idle']}</p>
            <Mascot mood={mood} size={200} look={look} shy={shy} />
          </div>
          <div className="sticker s1"><span>🍜</span><b>Swiggy</b><i>−₹349</i></div>
          <div className="sticker s2"><span>🪙</span><b>Allowance</b><i className="plus">+₹15,000</i></div>
        </div>
      </section>
      <section className="auth-form">
        <form onSubmit={submit} noValidate className="form">
          <div className="auth-mobile-logo"><Logo /></div>
          <div className="auth-mascot-sm" aria-hidden="true">
            <p className="bubble">{errors.form ? 'oops. check those details?' : BUBBLES[field || 'idle']}</p>
            <Mascot mood={mood} size={84} look={look} shy={shy} />
          </div>
          <h2>{signup ? 'Make your account' : 'Welcome back'}</h2>
          <p className="muted">{signup ? 'Takes about 20 seconds.' : 'Log in to see this month.'}</p>
          {signup && <Field label="Name" error={errors.name}><input value={form.name} onChange={set('name')} autoComplete="name" placeholder="Riya" {...focus('name')} /></Field>}
          <Field label="Email" error={errors.email}><input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" {...focus('email')} /></Field>
          <Field label="Password" error={errors.password}>
            <div className="pw">
              <input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete={signup ? 'new-password' : 'current-password'} placeholder="At least 6 characters" {...focus('password')} />
              <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}><Icon name="eye" size={18} /></button>
            </div>
          </Field>
          {errors.form && <div className="notice bad" role="alert">{errors.form}</div>}
          <button className="btn primary big" disabled={busy}>{busy ? 'One sec…' : signup ? 'Create account' : 'Log in'}</button>
          <p className="muted center">
            {signup ? 'Already have an account? ' : 'New here? '}
            <Link to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create an account'}</Link>
          </p>
        </form>
      </section>
    </div>
  );
}

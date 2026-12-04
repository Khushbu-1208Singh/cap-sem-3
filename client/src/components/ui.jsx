import Icon from './Icon';
import { EMOJIS, COLORS, monthLabel, shiftMonth } from '../utils';

export const Field = ({ label, error, hint, children }) => (
  <label className="field">
    <span className="field-label">{label}</span>
    {children}
    {error ? <span className="field-error" role="alert">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
  </label>
);

export const Segmented = ({ value, onChange, options, name }) => (
  <div className="seg" role="radiogroup" aria-label={name}>
    {options.map((o) => (
      <button type="button" key={o.value} role="radio" aria-checked={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
        {o.label}
      </button>
    ))}
  </div>
);

export const MonthSwitch = ({ month, onChange }) => (
  <div className="month-switch">
    <button type="button" className="icon-btn" onClick={() => onChange(shiftMonth(month, -1))} aria-label="Previous month"><Icon name="left" size={18} /></button>
    <strong>{monthLabel(month)}</strong>
    <button type="button" className="icon-btn" onClick={() => onChange(shiftMonth(month, 1))} aria-label="Next month"><Icon name="right" size={18} /></button>
  </div>
);

export const Empty = ({ emoji = '🫥', title, text, action }) => (
  <div className="empty">
    <div className="empty-emoji" aria-hidden="true">{emoji}</div>
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {action}
  </div>
);

export const Loading = ({ text = 'Loading…' }) => <div className="loading"><span className="dot" /><span className="dot" /><span className="dot" /><span className="sr">{text}</span></div>;

// the chunky progress pill; tone follows how much is used
export const Jelly = ({ pct, over, label }) => {
  const p = Math.max(0, Math.min(100, pct));
  const tone = over || pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok';
  return (
    <div className={`jelly ${tone}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="jelly-fill" style={{ width: `${p}%` }} />
    </div>
  );
};

export const EmojiPick = ({ value, onChange }) => (
  <div className="emoji-pick">
    <div className="emoji-grid">
      {EMOJIS.map((e) => (
        <button type="button" key={e} className={value === e ? 'on' : ''} onClick={() => onChange(e)} aria-label={`Use ${e}`}>{e}</button>
      ))}
    </div>
  </div>
);

export const ColorPick = ({ value, onChange }) => (
  <div className="color-pick">
    {COLORS.map((c) => (
      <button type="button" key={c} style={{ background: c }} className={value === c ? 'on' : ''} onClick={() => onChange(c)} aria-label={`Color ${c}`} />
    ))}
  </div>
);

export const Ring = ({ pct, size = 150, stroke = 12, children }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  const tone = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok';
  return (
    <div className={`ring ${tone}`} style={{ width: size, height: size }} role="img" aria-label={`${Math.round(pct)}% used`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-bar" strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
};

export const ErrorNote = ({ text, onRetry }) => (
  <div className="notice bad">
    <span>{text}</span>
    {onRetry && <button className="btn small ghost" onClick={onRetry}>Try again</button>}
  </div>
);

import { useAuth } from '../context/AuthContext';
import { fmt, dayLabel, METHOD_LABEL } from '../utils';

export default function TxRow({ tx, onClick, showDate = true }) {
  const { user } = useAuth();
  const c = tx.category || { emoji: '❔', name: 'Deleted', color: '#A9A4C9' };
  return (
    <button className="tx" onClick={() => onClick?.(tx)}>
      <span className="tx-emoji" style={{ '--cat': c.color }}>{c.emoji}</span>
      <span className="tx-main">
        <strong>{tx.title || c.name}</strong>
        <small>{c.name}{showDate ? ` • ${dayLabel(tx.date)}` : ''} • {METHOD_LABEL[tx.method] || 'UPI'}{tx.recurring ? ' • repeat' : ''}</small>
      </span>
      <span className={`tx-amt ${tx.type}`}>{tx.type === 'income' ? '+' : '−'}{fmt(tx.amount, user.currency)}</span>
    </button>
  );
}

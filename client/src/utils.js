const pad = (n) => String(n).padStart(2, '0');

export const fmt = (n, cur = 'INR', compact = false) =>
  new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency: cur,
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 1 : Number.isInteger(n) ? 0 : 2,
  }).format(n || 0);

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const thisMonth = () => todayStr().slice(0, 7);

export const shiftMonth = (m, delta) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const monthLabel = (m, short = false) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString('en-IN', short ? { month: 'short' } : { month: 'long', year: 'numeric' });
};
export const dayLabel = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const isoDay = (iso) => String(iso).slice(0, 10);

export const errMsg = (e) =>
  e?.response?.data?.message || (e?.request ? "Can't reach the server. Check your connection" : 'Something went wrong');

export const METHOD_LABEL = { upi: 'UPI', card: 'Card', cash: 'Cash', bank: 'Bank' };
export const EMOJIS = ['🎯', '🏖️', '🎧', '📱', '💻', '👟', '🎮', '✈️', '🏍️', '🎓', '🎁', '🛍️', '🍜', '🏠', '💊', '📚', '💡', '🛵', '🪙', '💼'];
export const COLORS = ['#9B8CFF', '#FF8FA3', '#6EF0C2', '#FFE16E', '#7FC8FF', '#FFB86B', '#C79BFF', '#FF6FD8'];

export const currencySymbol = (cur = 'INR') =>
  (0).toLocaleString(cur === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).replace(/[\d.,\s\u00a0]/g, '');
export const daysInMonthOf = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); };

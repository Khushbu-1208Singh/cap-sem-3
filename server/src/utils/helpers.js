import mongoose from 'mongoose';

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const currentMonth = () => new Date().toISOString().slice(0, 7);

export const monthRange = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return { start: new Date(Date.UTC(y, mo - 1, 1)), end: new Date(Date.UTC(y, mo, 1)) };
};
export const shiftMonth = (m, d) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1 + d, 1)).toISOString().slice(0, 7);
};
export const daysInMonth = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mo, 0)).getUTCDate();
};
export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const oid = (id) => new mongoose.Types.ObjectId(String(id));
export const money = (n, currency = 'INR') =>
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(n || 0);

export const DEFAULT_CATEGORIES = [
  { type: 'expense', name: 'Food', emoji: '🍜', color: '#FF8FA3' },
  { type: 'expense', name: 'Transport', emoji: '🛵', color: '#FFB86B' },
  { type: 'expense', name: 'Shopping', emoji: '🛍️', color: '#C79BFF' },
  { type: 'expense', name: 'Bills', emoji: '💡', color: '#7FC8FF' },
  { type: 'expense', name: 'Fun', emoji: '🎮', color: '#FF6FD8' },
  { type: 'expense', name: 'Health', emoji: '💊', color: '#6EF0C2' },
  { type: 'expense', name: 'Education', emoji: '📚', color: '#FFE16E' },
  { type: 'expense', name: 'Rent', emoji: '🏠', color: '#9B8CFF' },
  { type: 'expense', name: 'Other', emoji: '🧃', color: '#A9A4C9' },
  { type: 'income', name: 'Allowance', emoji: '🪙', color: '#6EF0C2' },
  { type: 'income', name: 'Salary', emoji: '💼', color: '#7FC8FF' },
  { type: 'income', name: 'Freelance', emoji: '💻', color: '#C79BFF' },
  { type: 'income', name: 'Gift', emoji: '🎁', color: '#FF8FA3' },
  { type: 'income', name: 'Other', emoji: '💸', color: '#FFE16E' },
];

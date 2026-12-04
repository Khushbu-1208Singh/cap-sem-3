// npm run seed: wipes the database and creates an admin, a demo user and ~3 months of sample data
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Category from './models/Category.js';
import Transaction from './models/Transaction.js';
import Budget from './models/Budget.js';
import Goal from './models/Goal.js';
import Recurring from './models/Recurring.js';
import { DEFAULT_CATEGORIES, currentMonth, shiftMonth } from './utils/helpers.js';

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User, Category, Transaction, Budget, Goal, Recurring].map((M) => M.deleteMany({})));

const make = async (name, email, password, role) => {
  const u = await User.create({ name, email, password, role });
  const cats = await Category.insertMany(DEFAULT_CATEGORIES.map((c) => ({ ...c, user: u._id })));
  return { u, cat: (n, t) => cats.find((c) => c.name === n && c.type === t)._id };
};

await make('Admin', 'admin@chillar.app', 'Admin@123', 'admin');
const { u, cat } = await make('Riya Sharma', 'demo@chillar.app', 'Demo@123', 'user');

let seed = 7;
const rnd = (a, b) => { seed = (seed * 9301 + 49297) % 233280; return Math.round(a + (seed / 233280) * (b - a)); };
const pool = [
  ['Food', 'Chai & samosa', 40, 120], ['Food', 'Swiggy order', 180, 520], ['Food', 'Canteen lunch', 70, 160],
  ['Transport', 'Metro recharge', 100, 300], ['Transport', 'Uber', 90, 340],
  ['Shopping', 'Myntra haul', 400, 2200], ['Fun', 'Movie night', 250, 600], ['Fun', 'Spotify / OTT', 119, 199],
  ['Bills', 'Phone recharge', 199, 299], ['Health', 'Pharmacy', 80, 400], ['Education', 'Course / books', 200, 900],
];
const month = currentMonth();
const today = new Date().getUTCDate();
const txs = [];
for (let back = 2; back >= 0; back--) {
  const m = shiftMonth(month, -back);
  const last = back === 0 ? today : 28;
  txs.push({ type: 'income', amount: 15000, category: cat('Allowance', 'income'), title: 'Monthly allowance', date: new Date(`${m}-01`) });
  txs.push({ type: 'income', amount: rnd(2000, 6000), category: cat('Freelance', 'income'), title: 'Design gig', date: new Date(`${m}-${String(Math.min(10, last)).padStart(2, '0')}`) });
  txs.push({ type: 'expense', amount: 6500, category: cat('Rent', 'expense'), title: 'PG rent', date: new Date(`${m}-02`) });
  for (let d = 1; d <= last; d++) {
    const n = rnd(0, 2);
    for (let i = 0; i < n; i++) {
      const [c, title, lo, hi] = pool[rnd(0, pool.length - 1)];
      txs.push({ type: 'expense', amount: rnd(lo, hi), category: cat(c, 'expense'), title, method: ['upi', 'upi', 'card', 'cash'][rnd(0, 3)], date: new Date(`${m}-${String(d).padStart(2, '0')}`) });
    }
  }
}
await Transaction.insertMany(txs.filter((t) => t.date <= new Date()).map((t) => ({ ...t, user: u._id })));
await Budget.create({ user: u._id, month, overall: 14000, categories: [
  { category: cat('Food', 'expense'), limit: 3500 }, { category: cat('Shopping', 'expense'), limit: 2000 }, { category: cat('Fun', 'expense'), limit: 1200 } ] });
await Goal.create([
  { user: u._id, name: 'Goa trip', emoji: '🏖️', target: 20000, saved: 7500 },
  { user: u._id, name: 'New earbuds', emoji: '🎧', target: 4000, saved: 3200 },
]);
const next = new Date(); next.setUTCMonth(next.getUTCMonth() + 1, 5); next.setUTCHours(0, 0, 0, 0);
await Recurring.create({ user: u._id, type: 'expense', amount: 199, category: cat('Fun', 'expense'), title: 'Spotify', frequency: 'monthly', nextDate: next });

console.log('Seeded.\n  admin: admin@chillar.app / Admin@123\n  demo:  demo@chillar.app / Demo@123');
await mongoose.disconnect();

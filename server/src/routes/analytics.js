import { Router } from 'express';
import Transaction from '../models/Transaction.js';
import Category from '../models/Category.js';
import Budget from '../models/Budget.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, currentMonth, daysInMonth, monthRange, shiftMonth, money, MONTH_RE, DAY_RE } from '../utils/helpers.js';
import { processRecurring } from '../utils/recurring.js';

const router = Router();
router.use(protect);

const totalsFor = async (user, start, end) => {
  const rows = await Transaction.aggregate([
    { $match: { user, date: { $gte: start, $lt: end } } },
    { $group: { _id: '$type', total: { $sum: '$amount' } } },
  ]);
  const t = { income: 0, expense: 0 };
  rows.forEach((r) => (t[r._id] = r.total));
  return t;
};

async function buildSummary(user, month, today) {
  const { start, end } = monthRange(month);
  const prevRange = monthRange(shiftMonth(month, -1));
  const match = { user: user._id, date: { $gte: start, $lt: end } };

  const [totals, prev, byCatRaw, dailyRaw, cats, budgetDoc, recent] = await Promise.all([
    totalsFor(user._id, start, end),
    totalsFor(user._id, prevRange.start, prevRange.end),
    Transaction.aggregate([
      { $match: { ...match, type: 'expense' } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Transaction.aggregate([
      { $match: match },
      { $group: { _id: { d: { $dayOfMonth: '$date' }, t: '$type' }, total: { $sum: '$amount' } } },
    ]),
    Category.find({ user: user._id }),
    Budget.findOne({ user: user._id, month }),
    Transaction.find(match).sort({ date: -1, createdAt: -1 }).limit(6).populate('category', 'name emoji color type'),
  ]);

  let budget = budgetDoc;
  if (!budget) budget = await Budget.findOne({ user: user._id, month: { $lt: month } }).sort({ month: -1 });

  const catMap = new Map(cats.map((c) => [String(c._id), c]));
  const byCategory = byCatRaw.map((r) => {
    const c = catMap.get(String(r._id));
    return {
      category: c ? { _id: c._id, name: c.name, emoji: c.emoji, color: c.color } : { name: 'Deleted', emoji: '❔', color: '#A9A4C9' },
      total: r.total,
      count: r.count,
      share: totals.expense ? Math.round((r.total / totals.expense) * 100) : 0,
    };
  });

  const dim = daysInMonth(month);
  const daily = Array.from({ length: dim }, (_, i) => ({ day: i + 1, expense: 0, income: 0 }));
  dailyRaw.forEach((r) => (daily[r._id.d - 1][r._id.t] = r.total));

  const overall = budget?.overall || 0;
  const remaining = overall - totals.expense;
  let dailyAllowance = null;
  let daysLeft = null;
  const todayStr = today && DAY_RE.test(today) ? today : new Date().toISOString().slice(0, 10);
  if (todayStr.slice(0, 7) === month) {
    daysLeft = dim - Number(todayStr.slice(8, 10)) + 1;
    dailyAllowance = overall && remaining > 0 ? Math.floor(remaining / daysLeft) : 0;
  }

  return {
    month,
    income: totals.income,
    expense: totals.expense,
    balance: totals.income - totals.expense,
    savingsRate: totals.income ? Math.round(((totals.income - totals.expense) / totals.income) * 100) : null,
    prev,
    byCategory,
    daily,
    recent,
    budget: { overall, spent: totals.expense, remaining, pct: overall ? Math.round((totals.expense / overall) * 100) : 0, dailyAllowance, daysLeft, inherited: !budgetDoc && !!budget },
    todayStr,
  };
}

router.get('/summary', asyncHandler(async (req, res) => {
  await processRecurring(req.user._id);
  const month = MONTH_RE.test(req.query.month) ? req.query.month : currentMonth();
  const { todayStr, ...summary } = await buildSummary(req.user, month, req.query.today);
  res.json(summary);
}));

router.get('/trends', asyncHandler(async (req, res) => {
  const n = Math.min(12, Math.max(2, parseInt(req.query.months) || 6));
  const end = MONTH_RE.test(req.query.month) ? req.query.month : currentMonth();
  const first = shiftMonth(end, -(n - 1));
  const rows = await Transaction.aggregate([
    { $match: { user: req.user._id, date: { $gte: monthRange(first).start, $lt: monthRange(end).end } } },
    { $group: { _id: { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, t: '$type' }, total: { $sum: '$amount' } } },
  ]);
  const items = Array.from({ length: n }, (_, i) => ({ month: shiftMonth(first, i), income: 0, expense: 0 }));
  rows.forEach((r) => {
    const slot = items.find((x) => x.month === r._id.m);
    if (slot) slot[r._id.t] = r.total;
  });
  res.json({ items: items.map((x) => ({ ...x, saved: x.income - x.expense })) });
}));

// plain-language read on the month, built from the numbers above
router.get('/insights', asyncHandler(async (req, res) => {
  const month = MONTH_RE.test(req.query.month) ? req.query.month : currentMonth();
  const s = await buildSummary(req.user, month, req.query.today);
  const cur = req.user.currency;
  const out = [];

  if (s.budget.overall) {
    if (s.budget.pct >= 100) out.push({ tone: 'bad', text: `You're ${money(-s.budget.remaining, cur)} over budget this month.` });
    else if (s.budget.pct >= 80) out.push({ tone: 'warn', text: `${s.budget.pct}% of your budget is gone. ${money(s.budget.remaining, cur)} left.` });
    else out.push({ tone: 'good', text: `${s.budget.pct}% of your budget used. You're pacing fine.` });
  } else {
    out.push({ tone: 'info', text: 'Set a monthly budget to get a daily spending allowance.' });
  }
  if (s.byCategory[0]) out.push({ tone: 'info', text: `${s.byCategory[0].category.name} is your biggest spend: ${s.byCategory[0].share}% (${money(s.byCategory[0].total, cur)}).` });
  if (s.prev.expense > 0 && s.expense > 0) {
    const diff = Math.round(((s.expense - s.prev.expense) / s.prev.expense) * 100);
    if (diff !== 0) out.push({ tone: diff > 0 ? 'warn' : 'good', text: `Spending is ${Math.abs(diff)}% ${diff > 0 ? 'higher' : 'lower'} than last month.` });
  }
  if (s.savingsRate !== null) {
    if (s.savingsRate < 0) out.push({ tone: 'bad', text: 'You spent more than you earned this month.' });
    else if (s.savingsRate >= 20) out.push({ tone: 'good', text: `You kept ${s.savingsRate}% of what you earned.` });
  }
  const upTo = s.todayStr.slice(0, 7) === month ? Number(s.todayStr.slice(8, 10)) : s.daily.length;
  const noSpend = s.daily.slice(0, upTo).filter((d) => d.expense === 0).length;
  if (noSpend >= 3) out.push({ tone: 'good', text: `${noSpend} no-spend days so far.` });
  res.json({ items: out });
}));

export default router;

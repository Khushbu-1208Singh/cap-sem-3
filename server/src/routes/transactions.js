import { Router } from 'express';
import { body, param } from 'express-validator';
import Transaction, { METHODS } from '../models/Transaction.js';
import Category from '../models/Category.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler, escapeRegex, monthRange, oid, MONTH_RE, DAY_RE } from '../utils/helpers.js';
import { processRecurring } from '../utils/recurring.js';
import mongoose from 'mongoose';

const router = Router();
router.use(protect);

const rules = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isFloat({ gt: 0, max: 1e9 }).withMessage('Amount must be more than 0').toFloat(),
  body('category').isMongoId().withMessage('Pick a category'),
  body('title').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Note can be 80 characters at most'),
  body('date').isISO8601().withMessage('Pick a valid date'),
  body('method').optional().isIn(METHODS).withMessage('Pick UPI, card, cash or bank'),
];
const idRule = param('id').isMongoId().withMessage('Invalid id');

async function checkCategory(req) {
  const cat = await Category.findOne({ _id: req.body.category, user: req.user._id });
  if (!cat) throw new ApiError(400, 'That category does not exist');
  if (cat.type !== req.body.type) throw new ApiError(400, `${cat.name} is an ${cat.type} category`);
  return cat;
}

function buildFilter(req) {
  const { type, category, q, month, from, to, method, min, max } = req.query;
  const f = { user: req.user._id };
  if (['income', 'expense'].includes(type)) f.type = type;
  if (category && mongoose.isValidObjectId(category)) f.category = oid(category);
  if (METHODS.includes(method)) f.method = method;
  if (q) f.title = { $regex: escapeRegex(String(q).slice(0, 60)), $options: 'i' };
  if (month && MONTH_RE.test(month)) {
    const { start, end } = monthRange(month);
    f.date = { $gte: start, $lt: end };
  } else if ((from && DAY_RE.test(from)) || (to && DAY_RE.test(to))) {
    f.date = {};
    if (from && DAY_RE.test(from)) f.date.$gte = new Date(from);
    if (to && DAY_RE.test(to)) f.date.$lt = new Date(new Date(to).getTime() + 86400000);
  }
  if (min || max) {
    f.amount = {};
    if (min && !isNaN(min)) f.amount.$gte = Number(min);
    if (max && !isNaN(max)) f.amount.$lte = Number(max);
  }
  return f;
}

const SORTS = { newest: { date: -1, createdAt: -1 }, oldest: { date: 1 }, high: { amount: -1 }, low: { amount: 1 } };

router.get('/', asyncHandler(async (req, res) => {
  await processRecurring(req.user._id);
  const filter = buildFilter(req);
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const [items, total, sums] = await Promise.all([
    Transaction.find(filter).sort(SORTS[req.query.sort] || SORTS.newest).skip((page - 1) * limit).limit(limit)
      .populate('category', 'name emoji color type'),
    Transaction.countDocuments(filter),
    Transaction.aggregate([{ $match: filter }, { $group: { _id: '$type', total: { $sum: '$amount' } } }]),
  ]);
  const totals = { income: 0, expense: 0 };
  sums.forEach((s) => (totals[s._id] = s.total));
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)), totals });
}));

router.get('/export', asyncHandler(async (req, res) => {
  const items = await Transaction.find(buildFilter(req)).sort({ date: -1 }).limit(10000).populate('category', 'name');
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = ['Date,Type,Category,Note,Method,Amount'];
  items.forEach((t) =>
    rows.push([t.date.toISOString().slice(0, 10), t.type, esc(t.category?.name), esc(t.title), t.method, t.amount].join(','))
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="chillar-transactions.csv"');
  res.send(rows.join('\n'));
}));

router.post('/', rules, validate, asyncHandler(async (req, res) => {
  const cat = await checkCategory(req);
  const { type, amount, category, title, date, method } = req.body;
  const item = await Transaction.create({ user: req.user._id, type, amount, category, title: title || cat.name, date, method });
  res.status(201).json({ item: await item.populate('category', 'name emoji color type') });
}));

router.put('/:id', idRule, rules, validate, asyncHandler(async (req, res) => {
  const cat = await checkCategory(req);
  const item = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Transaction not found');
  const { type, amount, category, title, date, method } = req.body;
  Object.assign(item, { type, amount, category, title: title || cat.name, date, method: method || item.method });
  await item.save();
  res.json({ item: await item.populate('category', 'name emoji color type') });
}));

router.delete('/:id', idRule, validate, asyncHandler(async (req, res) => {
  const item = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Transaction not found');
  res.json({ message: 'Transaction deleted' });
}));

export default router;

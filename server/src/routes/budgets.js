import { Router } from 'express';
import { body, param } from 'express-validator';
import Budget from '../models/Budget.js';
import Category from '../models/Category.js';
import Transaction from '../models/Transaction.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler, monthRange, oid, MONTH_RE } from '../utils/helpers.js';

const router = Router();
router.use(protect);

const monthRule = param('month').matches(MONTH_RE).withMessage('Month must look like 2026-11');

router.get('/:month', monthRule, validate, asyncHandler(async (req, res) => {
  const { month } = req.params;
  let budget = await Budget.findOne({ user: req.user._id, month });
  let inherited = false;
  if (!budget) {
    // no budget for this month yet: show the most recent earlier one as a starting point
    budget = await Budget.findOne({ user: req.user._id, month: { $lt: month } }).sort({ month: -1 });
    inherited = !!budget;
  }
  const { start, end } = monthRange(month);
  const spent = await Transaction.aggregate([
    { $match: { user: req.user._id, type: 'expense', date: { $gte: start, $lt: end } } },
    { $group: { _id: '$category', total: { $sum: '$amount' } } },
  ]);
  const spentByCategory = {};
  let spentTotal = 0;
  spent.forEach((s) => { spentByCategory[s._id] = s.total; spentTotal += s.total; });
  res.json({
    month,
    overall: budget?.overall || 0,
    categories: (budget?.categories || []).map((c) => ({ category: c.category, limit: c.limit })),
    spentTotal,
    spentByCategory,
    inherited,
  });
}));

router.put(
  '/:month',
  monthRule,
  [
    body('overall').isFloat({ min: 0, max: 1e10 }).withMessage('Monthly budget must be 0 or more').toFloat(),
    body('categories').optional().isArray({ max: 50 }).withMessage('Categories must be a list'),
    body('categories.*.category').isMongoId().withMessage('Invalid category'),
    body('categories.*.limit').isFloat({ min: 0, max: 1e10 }).withMessage('Category limits must be 0 or more').toFloat(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const cats = req.body.categories || [];
    if (cats.length) {
      const owned = await Category.countDocuments({ user: req.user._id, type: 'expense', _id: { $in: cats.map((c) => oid(c.category)) } });
      if (owned !== new Set(cats.map((c) => String(c.category))).size) throw new ApiError(400, 'One of the categories is not yours');
    }
    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, month: req.params.month },
      { overall: req.body.overall, categories: cats.filter((c) => c.limit > 0).map((c) => ({ category: c.category, limit: c.limit })) },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json({ budget });
  })
);

router.delete('/:month', monthRule, validate, asyncHandler(async (req, res) => {
  await Budget.deleteOne({ user: req.user._id, month: req.params.month });
  res.json({ message: 'Budget cleared' });
}));

export default router;

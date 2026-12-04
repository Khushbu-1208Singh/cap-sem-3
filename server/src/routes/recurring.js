import { Router } from 'express';
import { body, param } from 'express-validator';
import Recurring from '../models/Recurring.js';
import Category from '../models/Category.js';
import { METHODS } from '../models/Transaction.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';
import { processRecurring } from '../utils/recurring.js';

const router = Router();
router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid id');
const rules = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isFloat({ gt: 0, max: 1e9 }).withMessage('Amount must be more than 0').toFloat(),
  body('category').isMongoId().withMessage('Pick a category'),
  body('title').trim().isLength({ min: 1, max: 80 }).withMessage('Give it a name (up to 80 characters)'),
  body('frequency').isIn(['daily', 'weekly', 'monthly']).withMessage('Pick daily, weekly or monthly'),
  body('nextDate').isISO8601().withMessage('Pick the next date'),
  body('method').optional().isIn(METHODS).withMessage('Invalid payment method'),
  body('active').optional().isBoolean().withMessage('Active must be true or false'),
];

async function checkCategory(req) {
  const cat = await Category.findOne({ _id: req.body.category, user: req.user._id });
  if (!cat) throw new ApiError(400, 'That category does not exist');
  if (cat.type !== req.body.type) throw new ApiError(400, `${cat.name} is an ${cat.type} category`);
}

router.get('/', asyncHandler(async (req, res) => {
  await processRecurring(req.user._id);
  const items = await Recurring.find({ user: req.user._id }).sort({ nextDate: 1 }).populate('category', 'name emoji color');
  res.json({ items });
}));

router.post('/', rules, validate, asyncHandler(async (req, res) => {
  await checkCategory(req);
  const { type, amount, category, title, frequency, nextDate, method } = req.body;
  const item = await Recurring.create({ user: req.user._id, type, amount, category, title, frequency, nextDate, method });
  await processRecurring(req.user._id); // a start date in the past backfills immediately
  res.status(201).json({ item: await item.populate('category', 'name emoji color') });
}));

router.put('/:id', idRule, rules, validate, asyncHandler(async (req, res) => {
  await checkCategory(req);
  const item = await Recurring.findOne({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Repeat not found');
  const { type, amount, category, title, frequency, nextDate, method, active } = req.body;
  Object.assign(item, { type, amount, category, title, frequency, nextDate, method: method || item.method, active: active ?? item.active });
  await item.save();
  res.json({ item: await item.populate('category', 'name emoji color') });
}));

router.delete('/:id', idRule, validate, asyncHandler(async (req, res) => {
  const item = await Recurring.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Repeat not found');
  res.json({ message: 'Repeat deleted' });
}));

export default router;

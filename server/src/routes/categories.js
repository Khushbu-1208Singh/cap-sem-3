import { Router } from 'express';
import { body, param } from 'express-validator';
import Category from '../models/Category.js';
import Transaction from '../models/Transaction.js';
import Recurring from '../models/Recurring.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

const router = Router();
router.use(protect);

const rules = [
  body('name').trim().isLength({ min: 1, max: 24 }).withMessage('Name must be 1–24 characters'),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('emoji').optional().trim().isLength({ min: 1, max: 8 }).withMessage('Pick one emoji'),
  body('color').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Color must look like #A1B2C3'),
];
const idRule = param('id').isMongoId().withMessage('Invalid id');

router.get('/', asyncHandler(async (req, res) => {
  const items = await Category.find({ user: req.user._id }).sort({ type: 1, name: 1 });
  res.json({ items });
}));

router.post('/', rules, validate, asyncHandler(async (req, res) => {
  const { name, type, emoji, color } = req.body;
  const item = await Category.create({ user: req.user._id, name, type, emoji, color });
  res.status(201).json({ item });
}));

router.put('/:id', idRule, rules, validate, asyncHandler(async (req, res) => {
  const item = await Category.findOne({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Category not found');
  if (item.type !== req.body.type && (await Transaction.exists({ category: item._id })))
    throw new ApiError(400, 'This category has transactions, so its type cannot change');
  Object.assign(item, { name: req.body.name, type: req.body.type, emoji: req.body.emoji ?? item.emoji, color: req.body.color ?? item.color });
  await item.save();
  res.json({ item });
}));

router.delete('/:id', idRule, validate, asyncHandler(async (req, res) => {
  const item = await Category.findOne({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Category not found');
  const used = await Transaction.countDocuments({ category: item._id });
  if (used) throw new ApiError(400, `${used} transaction${used > 1 ? 's use' : ' uses'} this category. Move or delete them first`);
  if (await Recurring.exists({ category: item._id })) throw new ApiError(400, 'A repeating payment uses this category');
  await item.deleteOne();
  res.json({ message: 'Category deleted' });
}));

export default router;

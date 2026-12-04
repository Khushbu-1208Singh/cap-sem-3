import { Router } from 'express';
import { body, param } from 'express-validator';
import Goal from '../models/Goal.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

const router = Router();
router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid id');
const rules = [
  body('name').trim().isLength({ min: 1, max: 40 }).withMessage('Name must be 1–40 characters'),
  body('emoji').optional().trim().isLength({ min: 1, max: 8 }).withMessage('Pick one emoji'),
  body('target').isFloat({ min: 1, max: 1e10 }).withMessage('Target must be at least 1').toFloat(),
  body('deadline').optional({ values: 'falsy' }).isISO8601().withMessage('Pick a valid deadline'),
];

router.get('/', asyncHandler(async (req, res) => {
  res.json({ items: await Goal.find({ user: req.user._id }).sort({ createdAt: -1 }) });
}));

router.post('/', rules, validate, asyncHandler(async (req, res) => {
  const { name, emoji, target, deadline } = req.body;
  const item = await Goal.create({ user: req.user._id, name, emoji, target, deadline: deadline || undefined });
  res.status(201).json({ item });
}));

router.put('/:id', idRule, rules, validate, asyncHandler(async (req, res) => {
  const item = await Goal.findOne({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Goal not found');
  const { name, emoji, target, deadline } = req.body;
  Object.assign(item, { name, emoji: emoji || item.emoji, target, deadline: deadline || undefined });
  await item.save();
  res.json({ item });
}));

// positive amount adds to the pot, negative amount takes money out
router.post(
  '/:id/contribute',
  idRule,
  body('amount').isFloat({ min: -1e9, max: 1e9 }).withMessage('Enter an amount').toFloat(),
  validate,
  asyncHandler(async (req, res) => {
    const item = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!item) throw new ApiError(404, 'Goal not found');
    if (req.body.amount === 0) throw new ApiError(422, 'Amount cannot be 0');
    const next = item.saved + req.body.amount;
    if (next < 0) throw new ApiError(400, 'You cannot take out more than you saved');
    item.saved = next;
    await item.save();
    res.json({ item });
  })
);

router.delete('/:id', idRule, validate, asyncHandler(async (req, res) => {
  const item = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Goal not found');
  res.json({ message: 'Goal deleted' });
}));

export default router;

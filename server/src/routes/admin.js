import { Router } from 'express';
import { param } from 'express-validator';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Category from '../models/Category.js';
import Budget from '../models/Budget.js';
import Goal from '../models/Goal.js';
import Recurring from '../models/Recurring.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

const router = Router();
router.use(protect, adminOnly);

router.get('/stats', asyncHandler(async (_req, res) => {
  const week = new Date(Date.now() - 7 * 86400000);
  const [users, newUsers, transactions, volume] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: week } }),
    Transaction.countDocuments(),
    Transaction.aggregate([{ $group: { _id: '$type', total: { $sum: '$amount' } } }]),
  ]);
  const v = { income: 0, expense: 0 };
  volume.forEach((r) => (v[r._id] = r.total));
  res.json({ users, newUsers, transactions, volume: v });
}));

router.get('/users', asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(200);
  const counts = await Transaction.aggregate([{ $group: { _id: '$user', n: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ items: users.map((u) => ({ ...u.toPublic(), transactions: map.get(String(u._id)) || 0 })) });
}));

router.delete('/users/:id', param('id').isMongoId().withMessage('Invalid id'), validate, asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw new ApiError(404, 'User not found');
  if (target.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be deleted here');
  await Promise.all([Transaction, Category, Budget, Goal, Recurring].map((M) => M.deleteMany({ user: target._id })));
  await target.deleteOne();
  res.json({ message: 'User and their data deleted' });
}));

export default router;

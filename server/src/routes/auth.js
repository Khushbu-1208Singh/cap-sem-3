import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import User from '../models/User.js';
import Category from '../models/Category.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler, DEFAULT_CATEGORIES } from '../utils/helpers.js';
import { processRecurring } from '../utils/recurring.js';

const router = Router();
const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const emailRule = body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email');
const passRule = body('password').isLength({ min: 6, max: 100 }).withMessage('Password needs at least 6 characters');

router.post(
  '/register',
  [body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'), emailRule, passRule],
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) throw new ApiError(409, 'That email is already registered');
    const role = process.env.ADMIN_EMAIL && email === process.env.ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
    const user = await User.create({ name, email, password, role });
    await Category.insertMany(DEFAULT_CATEGORIES.map((c) => ({ ...c, user: user._id })));
    res.status(201).json({ token: sign(user._id), user: user.toPublic() });
  })
);

router.post(
  '/login',
  [emailRule, body('password').notEmpty().withMessage('Enter your password')],
  validate,
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email }).select('+password');
    if (!user || !(await user.matchPassword(req.body.password))) throw new ApiError(401, 'Email or password is wrong');
    await processRecurring(user._id);
    res.json({ token: sign(user._id), user: user.toPublic() });
  })
);

// JWTs are stateless, so logout just confirms; the client discards the token.
router.post('/logout', (_req, res) => res.json({ message: 'Logged out' }));

router.get('/me', protect, (req, res) => res.json({ user: req.user.toPublic() }));

router.put(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),
    body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP']).withMessage('Unsupported currency'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    if (req.body.name) req.user.name = req.body.name;
    if (req.body.currency) req.user.currency = req.body.currency;
    await req.user.save();
    res.json({ user: req.user.toPublic() });
  })
);

router.put(
  '/password',
  protect,
  [
    body('current').notEmpty().withMessage('Enter your current password'),
    body('next').isLength({ min: 6, max: 100 }).withMessage('New password needs at least 6 characters'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(req.body.current))) throw new ApiError(400, 'Current password is wrong');
    user.password = req.body.next;
    await user.save();
    res.json({ message: 'Password updated' });
  })
);

export default router;

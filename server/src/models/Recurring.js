import mongoose from 'mongoose';
import { METHODS } from './Transaction.js';

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    amount: { type: Number, required: true, min: 0.01, max: 1e9 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    method: { type: String, enum: METHODS, default: 'upi' },
    frequency: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
    nextDate: { type: Date, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Recurring', schema);

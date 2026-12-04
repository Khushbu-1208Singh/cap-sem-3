import mongoose from 'mongoose';

export const METHODS = ['upi', 'card', 'cash', 'bank'];

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    amount: { type: Number, required: true, min: 0.01, max: 1e9 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    title: { type: String, trim: true, maxlength: 80, default: '' },
    date: { type: Date, required: true, default: Date.now },
    method: { type: String, enum: METHODS, default: 'upi' },
    recurring: { type: mongoose.Schema.Types.ObjectId, ref: 'Recurring' },
  },
  { timestamps: true }
);
schema.index({ user: 1, date: -1 });

export default mongoose.model('Transaction', schema);

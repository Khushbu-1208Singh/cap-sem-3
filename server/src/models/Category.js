import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 24 },
    type: { type: String, enum: ['income', 'expense'], required: true },
    emoji: { type: String, default: '✨', maxlength: 8 },
    color: { type: String, default: '#9B8CFF', match: /^#[0-9a-fA-F]{6}$/ },
  },
  { timestamps: true }
);
schema.index({ user: 1, type: 1, name: 1 }, { unique: true });

export default mongoose.model('Category', schema);

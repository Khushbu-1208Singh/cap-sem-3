import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    overall: { type: Number, default: 0, min: 0, max: 1e10 },
    categories: [
      {
        _id: false,
        category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
        limit: { type: Number, required: true, min: 0, max: 1e10 },
      },
    ],
  },
  { timestamps: true }
);
schema.index({ user: 1, month: 1 }, { unique: true });

export default mongoose.model('Budget', schema);

import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    emoji: { type: String, default: '🎯', maxlength: 8 },
    target: { type: Number, required: true, min: 1, max: 1e10 },
    saved: { type: Number, default: 0, min: 0 },
    deadline: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Goal', schema);

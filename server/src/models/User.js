import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['admin', 'teacher'], default: 'teacher' },
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
}, { timestamps: true });

userSchema.index(
  { role: 1 },
  { unique: true, partialFilterExpression: { role: 'admin' } },
);

export default mongoose.model('User', userSchema);

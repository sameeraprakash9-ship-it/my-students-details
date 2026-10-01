import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: { type: String, required: true, trim: true },
  aadhaarNumber: {
    type: String,
    trim: true,
    default: '',
    validate: {
      validator: (value) => value === '' || /^\d{12}$/.test(value),
      message: 'Aadhaar number must contain exactly 12 digits',
    },
  },
  rollNo: { type: String, required: true, unique: true, trim: true },
  course: { type: String, required: true, trim: true },
  year: { type: String, required: true, trim: true },
  gender: { type: String, enum: ['Male', 'Female'], required: true },
  dob: { type: Date },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  parentName: { type: String, trim: true, default: '' },
  parentPhone: { type: String, trim: true, default: '' },
  parentEmail: {
    type: String,
    lowercase: true,
    trim: true,
    default: '',
    validate: {
      validator: (value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      message: 'Enter a valid parent email address',
    },
  },
  address: { type: String, trim: true, default: '' },
  photo: { type: String, trim: true, default: '' },
  signature: { type: String, trim: true, default: '' },
}, { timestamps: true });

export default mongoose.model('Student', studentSchema);

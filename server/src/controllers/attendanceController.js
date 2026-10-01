import AttendanceRecord from '../models/AttendanceRecord.js';
import mongoose from 'mongoose';
import Student from '../models/Student.js';

const isValidDate = (value) => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime())
  && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

export const listAttendance = async (request, response) => {
  const dateValue = request.query.date || new Date().toISOString().slice(0, 10);
  if (!isValidDate(dateValue)) return response.status(400).json({ message: 'Date must be a valid YYYY-MM-DD value' });
  const date = new Date(`${dateValue}T00:00:00.000Z`);
  const start = new Date(date); start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start); end.setUTCDate(end.getUTCDate() + 1);
  const records = await AttendanceRecord.find({ date: { $gte: start, $lt: end } }).populate('student', 'name rollNo course');
  return response.json({ records });
};

export const upsertAttendance = async (request, response) => {
  const { student, date, status, notes } = request.body || {};
  if (!mongoose.isValidObjectId(student)) return response.status(400).json({ message: 'A valid student ID is required' });
  const dateValue = date;
  if (!isValidDate(dateValue)) return response.status(400).json({ message: 'Date must be a valid YYYY-MM-DD value' });
  if (!['Present', 'Absent', 'Late'].includes(status)) {
    return response.status(400).json({ message: 'Status must be Present, Absent, or Late' });
  }
  if (notes !== undefined && typeof notes !== 'string') return response.status(400).json({ message: 'Notes must be text' });
  const studentExists = await Student.exists({ _id: student });
  if (!studentExists) return response.status(404).json({ message: 'Student not found' });
  const normalizedDate = new Date(`${dateValue}T00:00:00.000Z`);
  const record = await AttendanceRecord.findOneAndUpdate(
    { student, date: normalizedDate },
    { student, date: normalizedDate, status, notes: notes || '' },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  return response.json({ record });
};

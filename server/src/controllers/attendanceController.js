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

export const reportAttendance = async (request, response) => {
  const { period } = request.query;
  let start;
  let end;
  let groupFormat;

  if (period === 'daily') {
    const dateValue = request.query.date;
    if (!isValidDate(dateValue)) return response.status(400).json({ message: 'Date must be a valid YYYY-MM-DD value' });
    start = new Date(`${dateValue}T00:00:00.000Z`);
    end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    groupFormat = '%Y-%m-%d';
  } else if (period === 'monthly') {
    const monthValue = request.query.month;
    if (typeof monthValue !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthValue)) {
      return response.status(400).json({ message: 'Month must be a valid YYYY-MM value' });
    }
    start = new Date(`${monthValue}-01T00:00:00.000Z`);
    end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    groupFormat = '%Y-%m-%d';
  } else if (period === 'yearly') {
    const yearValue = request.query.year;
    if (typeof yearValue !== 'string' || !/^\d{4}$/.test(yearValue)) {
      return response.status(400).json({ message: 'Year must be a four-digit year' });
    }
    start = new Date(`${yearValue}-01-01T00:00:00.000Z`);
    end = new Date(start);
    end.setUTCFullYear(end.getUTCFullYear() + 1);
    groupFormat = '%Y-%m';
  } else {
    return response.status(400).json({ message: 'Period must be daily, monthly, or yearly' });
  }

  const dateFilter = { date: { $gte: start, $lt: end } };
  const [groupedRecords, records] = await Promise.all([
    AttendanceRecord.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: groupFormat, date: '$date', timezone: 'UTC' } },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]),
    period === 'daily'
      ? AttendanceRecord.find(dateFilter).sort({ date: 1 }).populate('student', 'name rollNo course year gender dob')
      : Promise.resolve([]),
  ]);

  const totals = { present: 0, absent: 0, late: 0, total: 0 };
  const breakdownByDate = new Map();
  for (const item of groupedRecords) {
    const key = item._id.date;
    const status = item._id.status.toLowerCase();
    const row = breakdownByDate.get(key) || { date: key, present: 0, absent: 0, late: 0, total: 0 };
    row[status] = item.count;
    row.total += item.count;
    totals[status] += item.count;
    totals.total += item.count;
    breakdownByDate.set(key, row);
  }

  return response.json({
    period,
    totals,
    breakdown: [...breakdownByDate.values()],
    records,
  });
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

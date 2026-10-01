import Student from '../models/Student.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isValidAadhaarNumber = (value) => value === undefined || value === null || value === ''
  || (typeof value === 'string' && /^\d{12}$/.test(value.trim()));
const requiredFields = ['name', 'email', 'phone', 'rollNo', 'course', 'year', 'gender'];
const writableFields = [
  ...requiredFields,
  'aadhaarNumber',
  'dob',
  'status',
  'parentName',
  'parentPhone',
  'parentEmail',
  'address',
  'photo',
  'signature',
];
const pickWritableFields = (body) => Object.fromEntries(
  Object.entries(body).filter(([field]) => writableFields.includes(field)),
);

export const listStudents = async (request, response) => {
  const page = Number(request.query.page ?? 1);
  const limit = Number(request.query.limit ?? 10);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return response.status(400).json({ message: 'Page must be positive and limit must be between 1 and 100' });
  }
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : '';
  const pattern = new RegExp(escapeRegex(search), 'i');
  const filter = search ? { $or: [{ name: pattern }, { rollNo: pattern }, { email: pattern }] } : {};
  const [students, total] = await Promise.all([
    Student.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Student.countDocuments(filter),
  ]);
  return response.json({ students, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
};

export const createStudent = async (request, response) => {
  const body = request.body || {};
  const studentData = pickWritableFields(body);
  if (requiredFields.some((field) => typeof studentData[field] !== 'string' || !studentData[field].trim())) {
    return response.status(400).json({ message: 'Name, email, phone, rollNo, course, year, and gender are required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentData.email.trim())) {
    return response.status(400).json({ message: 'Enter a valid student email address' });
  }
  if (!isValidAadhaarNumber(studentData.aadhaarNumber)) return response.status(400).json({ message: 'Aadhaar number must contain exactly 12 digits' });
  const student = await Student.create(studentData);
  return response.status(201).json({ student });
};

export const updateStudent = async (request, response) => {
  const body = request.body || {};
  const studentData = pickWritableFields(body);
  if (!isValidAadhaarNumber(studentData.aadhaarNumber)) return response.status(400).json({ message: 'Aadhaar number must contain exactly 12 digits' });
  if (studentData.email !== undefined && (typeof studentData.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentData.email.trim()))) {
    return response.status(400).json({ message: 'Enter a valid student email address' });
  }
  if (Object.keys(studentData).length === 0) return response.status(400).json({ message: 'At least one student field is required' });
  const student = await Student.findByIdAndUpdate(request.params.id, studentData, { new: true, runValidators: true });
  if (!student) return response.status(404).json({ message: 'Student not found' });
  return response.json({ student });
};

export const deleteStudent = async (request, response) => {
  const student = await Student.findByIdAndDelete(request.params.id);
  if (!student) return response.status(404).json({ message: 'Student not found' });
  return response.json({ message: 'Student deleted' });
};

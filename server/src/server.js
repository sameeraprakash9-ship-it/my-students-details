import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';

const app = express();
const port = process.env.PORT === undefined ? 5000 : Number(process.env.PORT);
const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
const clientUrl = new URL(clientOrigin);
const allowedOrigins = new Set([clientUrl.origin]);
if (clientUrl.hostname === 'localhost' || clientUrl.hostname === '127.0.0.1') {
  const loopbackHost = clientUrl.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
  allowedOrigins.add(`${clientUrl.protocol}//${loopbackHost}${clientUrl.port ? `:${clientUrl.port}` : ''}`);
}

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
}));
app.use(express.json({ limit: '7mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/attendance', attendanceRoutes);

app.use((request, response) => {
  response.status(404).json({ message: `Route not found: ${request.method} ${request.path}` });
});

app.use((error, _request, response, _next) => {
  console.error(error);
  if (error.code === 11000) {
    return response.status(409).json({ message: 'A record with this value already exists' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError' || error.type === 'entity.parse.failed') {
    return response.status(400).json({ message: error.message });
  }
  if (error.type === 'entity.too.large') {
    return response.status(413).json({ message: 'Request body is too large' });
  }
  return response.status(500).json({ message: 'Internal server error' });
});

const start = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value with at least 32 characters');
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port');
  }

  await mongoose.connect(process.env.MONGO_URI);
  app.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
};

start().catch((error) => {
  console.error('Unable to start API:', error.message);
  process.exitCode = 1;
});

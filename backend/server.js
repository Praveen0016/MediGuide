const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const http = require('http');
const connectDB = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');
const initSocket = require('./socket');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();
const httpServer = http.createServer(app);
const io = initSocket(httpServer);
app.set('io', io);

// Security Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10000, // Raised for active development testing
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again after 10 minutes',
  },
});
app.use('/api/', limiter);

// Dummy / Health Route
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'MediGuide Server is running' });
});

// Mount Routes
const authRoutes = require('./routes/auth');
const hospitalRoutes = require('./routes/hospital');
const appointmentRoutes = require('./routes/appointment');
const queueRoutes = require('./routes/queue');
const medicalReportRoutes = require('./routes/medicalReport');
const analyticsRoutes = require('./routes/analytics');
const symptomRoutes = require('./routes/symptom');

app.use('/api/auth', authRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/reports', medicalReportRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/symptoms', symptomRoutes);

// Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

module.exports = { app, server: httpServer };

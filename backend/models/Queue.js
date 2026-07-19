const mongoose = require('mongoose');

const activeQueueElementSchema = new mongoose.Schema({
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
  },
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  tokenNumber: {
    type: String,
    required: true,
  },
  priority: {
    type: String,
    enum: ['normal', 'emergency', 'critical'],
    default: 'normal',
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
  estimatedStartTime: {
    type: Date,
  },
  status: {
    type: String,
    enum: ['waiting', 'serving', 'skipped'],
    default: 'waiting',
  },
});

const queueSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      unique: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    currentToken: {
      type: String,
      default: null,
    },
    activeQueue: [activeQueueElementSchema],
    averageConsultationTime: {
      type: Number, // in minutes
      default: 15,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Queue', queueSchema);

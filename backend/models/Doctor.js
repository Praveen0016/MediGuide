const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema({
  day: {
    type: String, // 'Monday', 'Tuesday', ...
    required: true,
  },
  slots: [
    {
      type: String, // '09:00 AM', '09:30 AM', ...
      required: true,
    },
  ],
});

const doctorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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
    specialization: {
      type: String,
      required: true,
      trim: true,
    },
    experience: {
      type: Number,
      required: true,
    },
    consultationFee: {
      type: Number,
      required: true,
    },
    rating: {
      type: Number,
      default: 5.0,
    },
    status: {
      type: String,
      enum: ['active', 'on_break', 'offline'],
      default: 'offline',
    },
    availability: [availabilitySchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);

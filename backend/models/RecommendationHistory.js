const mongoose = require('mongoose');

const recommendationHistorySchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    symptomsInput: {
      type: String,
      required: true,
      trim: true,
    },
    recommendedDepartment: {
      type: String,
      required: true,
      trim: true,
    },
    urgencyLevel: {
      type: String,
      enum: ['green', 'yellow', 'orange', 'red'],
      required: true,
    },
    reason: {
      type: String,
      trim: true,
    },
    bookedAppointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RecommendationHistory', recommendationHistorySchema);

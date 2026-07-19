const mongoose = require('mongoose');

const symptomMappingSchema = new mongoose.Schema(
  {
    symptom: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    departmentName: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    defaultUrgency: {
      type: String,
      enum: ['green', 'yellow', 'orange', 'red'],
      default: 'green',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SymptomMapping', symptomMappingSchema);

const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Queue = require('../models/Queue');

// Helper to check if date is today
const isToday = (someDate) => {
  const today = new Date();
  return someDate.getDate() === today.getDate() &&
    someDate.getMonth() === today.getMonth() &&
    someDate.getFullYear() === today.getFullYear();
};

// @desc    Book a new appointment
// @route   POST /api/appointments
// @access  Private (Patient/Admin)
exports.bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, hospitalId, departmentId, dateTime, slot, priority } = req.body;

    // Verify all required fields
    if (!doctorId || !hospitalId || !departmentId || !dateTime || !slot) {
      return res.status(400).json({ success: false, error: 'Missing required fields: doctorId, hospitalId, departmentId, dateTime, slot' });
    }

    // Verify doctor exists
    const doctorObj = await Doctor.findById(doctorId).populate('user', 'name');
    if (!doctorObj) {
      return res.status(404).json({ success: false, error: 'Doctor not found' });
    }

    const apptDate = new Date(dateTime);
    
    // Create date range for the day (not modifying the original date)
    const dayStart = new Date(apptDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(apptDate);
    dayEnd.setHours(23, 59, 59, 999);

    // Check if slot is already booked for this doctor on this day
    const existing = await Appointment.findOne({
      doctor: doctorId,
      dateTime: {
        $gte: dayStart,
        $lte: dayEnd
      },
      slot,
      status: { $ne: 'cancelled' }
    });

    if (existing) {
      return res.status(400).json({ success: false, error: 'This time slot is already booked' });
    }

    // Auto-generate token number
    // E.g., Cardiology doctor Jenkins -> Cardio Prefix + next appointment number
    const count = await Appointment.countDocuments({
      doctor: doctorId,
      dateTime: {
        $gte: dayStart,
        $lte: dayEnd
      }
    });
    const prefix = doctorObj.specialization.substring(0, 3).toUpperCase();
    const tokenNumber = `${prefix}-${String(count + 1).padStart(3, '0')}`;

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctorId,
      hospital: hospitalId,
      department: departmentId,
      dateTime: new Date(dateTime),
      slot,
      priority: priority || 'normal',
      tokenNumber
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user appointments (Patient) or Schedule (Doctor)
// @route   GET /api/appointments
// @access  Private
exports.getAppointments = async (req, res, next) => {
  try {
    let query;

    if (req.user.role === 'patient') {
      query = Appointment.find({ patient: req.user._id });
    } else if (req.user.role === 'doctor') {
      const doctorProfile = await Doctor.findOne({ user: req.user._id });
      if (!doctorProfile) {
        return res.status(404).json({ success: false, error: 'Doctor profile not found' });
      }
      query = Appointment.find({ doctor: doctorProfile._id });
    } else {
      // admin sees all
      query = Appointment.find();
    }

    const appointments = await query
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name' }
      })
      .populate('hospital', 'name')
      .populate('department', 'name')
      .sort({ dateTime: -1 });

    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (error) {
    next(error);
  }
};

// @desc    Suggest best appointment slots and doctors (AI features)
// @route   GET /api/appointments/suggest
// @access  Private
exports.suggestBestSlots = async (req, res, next) => {
  try {
    const { departmentId, hospitalId, preferredTimeOfDay } = req.query; // 'morning', 'afternoon'

    if (!departmentId || !hospitalId) {
      return res.status(400).json({ success: false, error: 'Please specify departmentId and hospitalId' });
    }

    // Find all doctors in the department
    const doctors = await Doctor.find({ department: departmentId, hospital: hospitalId })
      .populate('user', 'name')
      .populate('department', 'name');

    if (doctors.length === 0) {
      return res.status(200).json({ success: true, msg: 'No doctors available in this department', data: [] });
    }

    // Heuristics:
    // 1. Analyze active queues for each doctor. Recommends doctor with shortest queue.
    // 2. Recommend slots based on preferred times and existing bookings.
    const recommendations = [];

    for (const doc of doctors) {
      // Get active queue length
      const queueObj = await Queue.findOne({ doctor: doc._id });
      const currentQueueLength = queueObj ? queueObj.activeQueue.length : 0;

      // Define default calendar slots
      const morningSlots = ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM'];
      const afternoonSlots = ['02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM'];
      const allAvailableSlots = preferredTimeOfDay === 'morning' ? morningSlots : preferredTimeOfDay === 'afternoon' ? afternoonSlots : [...morningSlots, ...afternoonSlots];

      // Query appointments for next 2 days to check booked slots
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const appointments = await Appointment.find({
        doctor: doc._id,
        dateTime: {
          $gte: new Date(tomorrow.setHours(0,0,0,0)),
          $lte: new Date(tomorrow.setHours(23,59,59,999))
        },
        status: { $ne: 'cancelled' }
      });

      const bookedSlots = appointments.map(a => a.slot);
      const freeSlots = allAvailableSlots.filter(slot => !bookedSlots.includes(slot));

      // Calculate a crowding coefficient (AI metric)
      // High rating + short queue = best suggestion
      const score = (doc.rating * 10) - (currentQueueLength * 2);

      recommendations.push({
        doctor: {
          id: doc._id,
          name: doc.user.name,
          specialization: doc.specialization,
          rating: doc.rating,
          consultationFee: doc.consultationFee,
        },
        activeQueueLength: currentQueueLength,
        recommendedSlots: freeSlots.slice(0, 3), // Suggest top 3 free slots for tomorrow
        matchScore: parseFloat(score.toFixed(2)),
      });
    }

    // Sort by match score descending (best match first)
    recommendations.sort((a, b) => b.matchScore - a.matchScore);

    res.status(200).json({
      success: true,
      message: 'AI suggestion report successfully computed',
      data: recommendations,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel appointment
// @route   PATCH /api/appointments/:id/cancel
// @access  Private
exports.cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    if (req.user.role === 'patient' && String(appointment.patient) !== String(req.user._id)) {
      return res.status(403).json({ success: false, error: 'Not authorized to cancel this appointment' });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    res.status(200).json({ success: true, message: 'Appointment cancelled successfully', data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Reschedule appointment
// @route   PATCH /api/appointments/:id/reschedule
// @access  Private
exports.rescheduleAppointment = async (req, res, next) => {
  try {
    const { dateTime, slot } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    if (req.user.role === 'patient' && String(appointment.patient) !== String(req.user._id)) {
      return res.status(403).json({ success: false, error: 'Not authorized to reschedule this appointment' });
    }

    // Validate new slot availability if needed, here updating directly
    appointment.dateTime = new Date(dateTime);
    appointment.slot = slot;
    appointment.status = 'rescheduled';
    await appointment.save();

    res.status(200).json({ success: true, message: 'Appointment rescheduled successfully', data: appointment });
  } catch (error) {
    next(error);
  }
};

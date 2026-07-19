const Queue = require('../models/Queue');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { sortQueue, calculateEstimatedWaitTimes } = require('../utils/queueSorter');
const { notifyUser } = require('../services/notification');

// @desc    Check-in patient into doctor's active queue
// @route   POST /api/queue/checkin
// @access  Private (Patient/Admin)
exports.checkInPatient = async (req, res, next) => {
  try {
    const { appointmentId } = req.body;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    // Only allow patient to check-in their own appointment
    if (req.user.role === 'patient' && String(appointment.patient) !== String(req.user._id)) {
      return res.status(403).json({ success: false, error: 'Not authorized to check-in this appointment' });
    }

    const doctorProfile = await Doctor.findById(appointment.doctor);
    if (!doctorProfile) {
      return res.status(404).json({ success: false, error: 'Doctor profile not found' });
    }

    let queue = await Queue.findOne({ doctor: doctorProfile._id });
    if (!queue) {
      queue = await Queue.create({
        doctor: doctorProfile._id,
        hospital: doctorProfile.hospital,
        department: doctorProfile.department,
        activeQueue: [],
        currentToken: null,
      });
    }

    // Check if appointment is already in active queue
    const isAlreadyCheckedIn = queue.activeQueue.some(
      (item) => String(item.appointment) === String(appointmentId)
    );
    if (isAlreadyCheckedIn) {
      return res.status(400).json({ success: false, error: 'Patient is already in the queue' });
    }

    // Push into active queue
    queue.activeQueue.push({
      appointment: appointment._id,
      patient: appointment.patient,
      tokenNumber: appointment.tokenNumber,
      priority: appointment.priority,
      status: 'waiting',
      joinedAt: new Date(),
    });

    // Run sort & EWT estimator algorithms
    queue.activeQueue = sortQueue(queue.activeQueue);
    queue.activeQueue = calculateEstimatedWaitTimes(queue.activeQueue, queue.averageConsultationTime);

    // If queue currentToken is null and someone is waiting, start serving or set token
    if (!queue.currentToken && queue.activeQueue.length > 0) {
      const firstItem = queue.activeQueue.find(item => item.status === 'waiting');
      if (firstItem) {
        firstItem.status = 'serving';
        queue.currentToken = firstItem.tokenNumber;
      }
    }

    await queue.save();

    // Send check-in notifications
    const patientUser = await User.findById(appointment.patient);
    if (patientUser) {
      await notifyUser(
        req.app,
        patientUser._id,
        patientUser.email,
        `You have checked in for Doctor ${doctorProfile.specialization || 'Consultant'}. Your token is: ${appointment.tokenNumber}.`,
        'queue_update'
      );
    }

    // Broadcast live update over Socket.io if globally bound (implemented later)
    if (req.app.get('io')) {
      req.app.get('io').to(`queue:${doctorProfile._id}`).emit('queue_updated', queue);
    }

    res.status(200).json({ success: true, data: queue });
  } catch (error) {
    next(error);
  }
};

// @desc    Get live queue details and estimated waiting times for a doctor
// @route   GET /api/queue/live/:doctorId
// @access  Private
exports.getLiveQueue = async (req, res, next) => {
  try {
    const queue = await Queue.findOne({ doctor: req.params.doctorId })
      .populate({
        path: 'activeQueue.patient',
        select: 'name email',
      })
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name' },
      });

    if (!queue) {
      return res.status(200).json({
        success: true,
        data: {
          currentToken: null,
          activeQueue: [],
          averageConsultationTime: 15,
        },
      });
    }

    // Calculate details for requesting patient
    let patientPosition = -1;
    let patientsAheadCount = 0;
    let estimatedWaitTime = 0;

    const patientQueueIndex = queue.activeQueue.findIndex(
      (item) => String(item.patient._id) === String(req.user._id)
    );

    if (patientQueueIndex !== -1) {
      patientPosition = patientQueueIndex + 1;
      const targetItem = queue.activeQueue[patientQueueIndex];
      
      // Count waiting details
      patientsAheadCount = queue.activeQueue
        .slice(0, patientQueueIndex)
        .filter((item) => item.status === 'waiting' || item.status === 'serving').length;
      
      if (targetItem.estimatedStartTime) {
        estimatedWaitTime = Math.max(
          0,
          Math.round((new Date(targetItem.estimatedStartTime) - new Date()) / 60000)
        );
      }
    }

    res.status(200).json({
      success: true,
      data: {
        ...queue.toObject(),
        patientPosition,
        patientsAheadCount,
        estimatedWaitTime,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Progress queue (Mark current complete and serve next patient)
// @route   PATCH /api/queue/progress
// @access  Private (Doctor/Admin)
exports.progressQueue = async (req, res, next) => {
  try {
    const { doctorId } = req.body;
    let targetDoctorId = doctorId;

    if (req.user.role === 'doctor') {
      const docProfile = await Doctor.findOne({ user: req.user._id });
      if (!docProfile) {
        return res.status(404).json({ success: false, error: 'Doctor profile not found' });
      }
      targetDoctorId = docProfile._id;
    }

    const queue = await Queue.findOne({ doctor: targetDoctorId });
    if (!queue) {
      return res.status(404).json({ success: false, error: 'Queue check-in room not active yet' });
    }

    // Complete the serving user
    const servingIdx = queue.activeQueue.findIndex((item) => item.status === 'serving');
    if (servingIdx !== -1) {
      const completedItem = queue.activeQueue[servingIdx];
      await Appointment.findByIdAndUpdate(completedItem.appointment, { status: 'completed' });
      queue.activeQueue.splice(servingIdx, 1);
    }

    // Move next waiting patient to serving
    const nextIdx = queue.activeQueue.findIndex((item) => item.status === 'waiting');
    if (nextIdx !== -1) {
      queue.activeQueue[nextIdx].status = 'serving';
      queue.currentToken = queue.activeQueue[nextIdx].tokenNumber;

      // Notify the patient who is now being served
      const servedPatient = await User.findById(queue.activeQueue[nextIdx].patient);
      if (servedPatient) {
        await notifyUser(
          req.app,
          servedPatient._id,
          servedPatient.email,
          `Token ${queue.currentToken}: It is your turn now! Please proceed to the consultation room.`,
          'queue_update'
        );
      }
    } else {
      queue.currentToken = null;
    }

    // Recount, sort, and estimate EWT
    queue.activeQueue = sortQueue(queue.activeQueue);
    queue.activeQueue = calculateEstimatedWaitTimes(queue.activeQueue, queue.averageConsultationTime);

    await queue.save();

    // Broadcast live updates
    if (req.app.get('io')) {
      req.app.get('io').to(`queue:${targetDoctorId}`).emit('queue_updated', queue);
    }

    res.status(200).json({ success: true, data: queue });
  } catch (error) {
    next(error);
  }
};

// @desc    Skip patient currently in queue
// @route   PATCH /api/queue/skip
// @access  Private (Doctor/Admin)
exports.skipPatient = async (req, res, next) => {
  try {
    const { appointmentId } = req.body;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    const queue = await Queue.findOne({ doctor: appointment.doctor });
    if (!queue) {
      return res.status(404).json({ success: false, error: 'Queue not found' });
    }

    const patientIndex = queue.activeQueue.findIndex(
      (item) => String(item.appointment) === String(appointmentId)
    );

    if (patientIndex === -1) {
      return res.status(400).json({ success: false, error: 'Patient not active in queue' });
    }

    // Change status to skipped
    queue.activeQueue[patientIndex].status = 'skipped';

    // If skipped patient was serving, reset current token
    if (queue.currentToken === queue.activeQueue[patientIndex].tokenNumber) {
      // Find next waiting
      const nextIdx = queue.activeQueue.findIndex((item) => item.status === 'waiting');
      if (nextIdx !== -1) {
        queue.activeQueue[nextIdx].status = 'serving';
        queue.currentToken = queue.activeQueue[nextIdx].tokenNumber;
      } else {
        queue.currentToken = null;
      }
    }

    queue.activeQueue = sortQueue(queue.activeQueue);
    queue.activeQueue = calculateEstimatedWaitTimes(queue.activeQueue, queue.averageConsultationTime);

    await queue.save();

    if (req.app.get('io')) {
      req.app.get('io').to(`queue:${appointment.doctor}`).emit('queue_updated', queue);
    }

    res.status(200).json({ success: true, data: queue });
  } catch (error) {
    next(error);
  }
};

// @desc    Emergency override (Triage walk-in critical case ahead immediately)
// @route   POST /api/queue/emergency
// @access  Private (Doctor/Admin)
exports.emergencyOverride = async (req, res, next) => {
  try {
    const { patientName, email, gender, dateOfBirth, priority } = req.body; // walkin emergency details
    
    let targetDoctorId;
    if (req.user.role === 'doctor') {
      const doc = await Doctor.findOne({ user: req.user._id });
      if (!doc) return res.status(404).json({ success: false, error: 'Doctor profile not found' });
      targetDoctorId = doc._id;
    } else {
      // admin specifies doctorId
      targetDoctorId = req.body.doctorId;
      if (!targetDoctorId) {
        return res.status(400).json({ success: false, error: 'Please specify doctorId for emergency override' });
      }
    }

    const doctorProfile = await Doctor.findById(targetDoctorId);
    if (!doctorProfile) {
      return res.status(404).json({ success: false, error: 'Doctor not found' });
    }

    // Find or create emergency user
    let user = await User.findOne({ email });
    if (!user) {
      // create temporary user
      user = await User.create({
        name: patientName,
        email: email || `emergency.${Date.now()}@mediqueue.tmp`,
        password: `bypass_pw_${Date.now()}`,
        role: 'patient',
      });
      // create temporary patient profile
      await Patient.create({
        user: user._id,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : new Date(),
        gender: gender || 'other',
        emergencyContact: {
          name: 'Hospital Staff (Triage)',
          relationship: 'Bypass',
          phone: doctorProfile.hospital.contactNumber || '911',
        },
      });
    }

    // Create walk-in appointment
    const prefix = 'EMER';
    const count = await Appointment.countDocuments({
      doctor: targetDoctorId,
      dateTime: {
        $gte: new Date(new Date().setHours(0,0,0,0)),
        $lte: new Date(new Date().setHours(23,59,59,999)),
      },
    });
    const tokenNumber = `${prefix}-${String(count + 1).padStart(3, '0')}`;

    const appt = await Appointment.create({
      patient: user._id,
      doctor: targetDoctorId,
      hospital: doctorProfile.hospital,
      department: doctorProfile.department,
      dateTime: new Date(),
      slot: 'EMERGENCY WALK-IN',
      priority: priority || 'critical',
      status: 'confirmed',
      tokenNumber,
    });

    // Load queue
    let queue = await Queue.findOne({ doctor: targetDoctorId });
    if (!queue) {
      queue = await Queue.create({
        doctor: targetDoctorId,
        hospital: doctorProfile.hospital,
        department: doctorProfile.department,
        activeQueue: [],
      });
    }

    // Join active queue as critical priority
    queue.activeQueue.push({
      appointment: appt._id,
      patient: user._id,
      tokenNumber,
      priority: appt.priority,
      status: 'waiting',
      joinedAt: new Date(),
    });

    // Run sort & wait time adjustments
    queue.activeQueue = sortQueue(queue.activeQueue);
    queue.activeQueue = calculateEstimatedWaitTimes(queue.activeQueue, queue.averageConsultationTime);

    // If nobody is serving, set to serve this patient immediately
    if (!queue.currentToken && queue.activeQueue.length > 0) {
      const serveItem = queue.activeQueue.find(item => item.status === 'waiting');
      if (serveItem) {
        serveItem.status = 'serving';
        queue.currentToken = serveItem.tokenNumber;
      }
    }

    await queue.save();

    // Notify affected patient in waiting queue that an emergency bypassed them
    const nextWaiting = queue.activeQueue.find(item => item.status === 'waiting');
    if (nextWaiting) {
      const waitUser = await User.findById(nextWaiting.patient);
      if (waitUser) {
        await notifyUser(
          req.app,
          waitUser._id,
          waitUser.email,
          `Please note a delay in your check-up. A critical emergency patient (Token: ${tokenNumber}) is currently being serving ahead of you.`,
          'queue_update'
        );
      }
    }

    // Broadcast emergency updates (banner popup on clients)
    if (req.app.get('io')) {
      req.app.get('io').to(`queue:${targetDoctorId}`).emit('emergency_alert', {
        message: `ALERT: Critical Emergency patient containing token ${tokenNumber} has been prioritized ahead in the queue.`,
        queue,
      });
    }

    res.status(201).json({ success: true, data: queue });
  } catch (error) {
    next(error);
  }
};

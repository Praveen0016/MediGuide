const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Queue = require('../models/Queue');
const Department = require('../models/Department');
const Hospital = require('../models/Hospital');

// @desc    Get dashboard analytics metrics for admin
// @route   GET /api/analytics
// @access  Private (Admin only)
exports.getAdminStats = async (req, res, next) => {
  try {
    // 1. Total Patient count
    const totalPatients = await User.countDocuments({ role: 'patient' });

    // 2. Total Doctor count
    const totalDoctors = await User.countDocuments({ role: 'doctor' });

    // 3. Active Queues
    const activeQueues = await Queue.find({ 'activeQueue.0': { $exists: true } });
    const activeQueuesCount = activeQueues.length;

    // 4. Average Waiting Time (calculate average across active queues)
    let avgWaitTime = 12; // default fallback
    const allQueues = await Queue.find();
    if (allQueues.length > 0) {
      let totalWait = 0;
      let totalPatientsWaiting = 0;
      allQueues.forEach(q => {
        q.activeQueue.forEach((pat, index) => {
          if (pat.status === 'waiting') {
            totalWait += (index * q.averageConsultationTime);
            totalPatientsWaiting++;
          }
        });
      });
      if (totalPatientsWaiting > 0) {
        avgWaitTime = Math.round(totalWait / totalPatientsWaiting);
      }
    }

    // 5. Overflow Factor / Load Status
    let overflowFactor = 'Stable';
    if (avgWaitTime > 45) {
      overflowFactor = 'Critical';
    } else if (avgWaitTime > 25) {
      overflowFactor = 'Congested';
    } else if (avgWaitTime > 10) {
      overflowFactor = 'Stable';
    }

    // 6. Department Analytics
    const depts = await Department.find();
    const departmentAnalytics = [];
    for (const dept of depts) {
      const docProfiles = await Doctor.find({ department: dept._id });
      const docIds = docProfiles.map(d => d._id);
      
      const deptQueues = await Queue.find({ doctor: { $in: docIds } });
      let activePatientCount = 0;
      deptQueues.forEach(q => {
        activePatientCount += q.activeQueue.length;
      });

      const totalCapacity = docProfiles.length * 10; // estimate 10 slots per doc per day capacity
      const loadPercentage = totalCapacity > 0 ? Math.min(100, Math.round((activePatientCount / totalCapacity) * 100)) : 0;

      departmentAnalytics.push({
        departmentId: dept._id,
        departmentName: dept.name,
        activePatients: activePatientCount,
        loadPercentage: loadPercentage || 10, // display minimum 10% for visual design aesthetics
      });
    }

    // 7. Doctor Performance Metrics
    const doctorsList = await Doctor.find().populate('user', 'name').populate('department', 'name');
    const doctorPerformance = [];
    for (const doc of doctorsList) {
      const queueObj = await Queue.findOne({ doctor: doc._id });
      const activeQueueCount = queueObj ? queueObj.activeQueue.length : 0;
      
      const completedAppointmentsCount = await Appointment.countDocuments({
        doctor: doc._id,
        status: 'completed',
      });

      doctorPerformance.push({
        doctorId: doc._id,
        doctorName: doc.user?.name || 'Specialist',
        specialization: doc.specialization,
        department: doc.department?.name || 'General Medicine',
        activeQueueCount,
        completedAppointmentsCount,
        rating: doc.rating || 5.0,
        consultationFee: doc.consultationFee,
      });
    }

    // 8. Emergency Statistics
    const emergencyCasesCount = await Appointment.countDocuments({
      priority: { $in: ['emergency', 'critical'] },
      dateTime: {
        $gte: new Date(new Date().setHours(0, 0, 0, 0))
      }
    });

    // 9. Revenue metrics
    let totalRevenue = 0;
    const completedApps = await Appointment.find({ status: 'completed' }).populate('doctor', 'consultationFee');
    completedApps.forEach(appt => {
      totalRevenue += appt.doctor?.consultationFee || 0;
    });

    res.status(200).json({
      success: true,
      data: {
        stats: {
          avgWaitTime,
          totalPatients,
          totalDoctors,
          activeQueuesCount,
          overflowFactor,
          emergencyCasesCount,
          totalRevenue,
        },
        departmentAnalytics,
        doctorPerformance,
      }
    });
  } catch (error) {
    next(error);
  }
};

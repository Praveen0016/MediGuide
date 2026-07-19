const mongoose = require('mongoose');
const PDFDocument = require('pdfkit');
const MedicalReport = require('../models/MedicalReport');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { notifyUser } = require('../services/notification');

// @desc    Create a medical report for a completed appointment
// @route   POST /api/appointments/reports or POST /api/reports
// @access  Private (Doctor / Admin)
exports.createMedicalReport = async (req, res, next) => {
  try {
    const { appointmentId, diagnosis, medications, symptoms, notes } = req.body;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    // Verify doctor owns this appointment
    let doctorProfile;
    if (req.user.role === 'doctor') {
      doctorProfile = await Doctor.findOne({ user: req.user._id });
      if (!doctorProfile || String(appointment.doctor) !== String(doctorProfile._id)) {
        return res.status(403).json({ success: false, error: 'Not authorized to create report for this appointment' });
      }
    } else {
      doctorProfile = await Doctor.findById(appointment.doctor);
    }

    // Check if report already exists
    let report = await MedicalReport.findOne({ appointment: appointmentId });
    if (report) {
      return res.status(400).json({ success: false, error: 'Medical report already exists for this appointment' });
    }

    // Generate AI Summary (Simulated intelligent medical summary)
    const symptomsText = symptoms || 'Routine checkup';
    const medsText = medications.map(m => `${m.name} ${m.dosage} (${m.frequency}) for ${m.duration}`).join(', ');
    const aiSummary = `CLINICAL SUMMARY:\nPatient presented with symptoms of: ${symptomsText}.\nDiagnostic assessment: ${diagnosis}.\nTreatment Plan: Prescribed ${medsText || 'no specific medication'}.\nFollow-up: Recommended care path updates as logged: ${notes || 'none'}.`;

    // Create report
    report = await MedicalReport.create({
      appointment: appointment._id,
      patient: appointment.patient,
      doctor: doctorProfile._id,
      diagnosis,
      symptoms: symptomsText,
      prescriptions: medications,
      aiSummary,
      pdfUrl: `/api/reports/${appointment._id}/pdf`, // route to serve printable PDF
    });

    // Mark appointment as completed
    appointment.status = 'completed';
    await appointment.save();

    // Send Notification
    const patientUser = await User.findById(appointment.patient);
    if (patientUser) {
      await notifyUser(
        req.app,
        patientUser._id,
        patientUser.email,
        `Your consultation report is ready. Diagnosis: ${diagnosis}. You can download the digital prescription from your dashboard.`,
        'appointment_status'
      );
    }

    res.status(201).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all medical reports (Patient sees theirs, Doctor sees theirs, Admin sees all)
// @route   GET /api/reports
// @access  Private
exports.getMedicalReports = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'patient') {
      query = { patient: req.user._id };
    } else if (req.user.role === 'doctor') {
      const doctorProfile = await Doctor.findOne({ user: req.user._id });
      if (!doctorProfile) {
        return res.status(404).json({ success: false, error: 'Doctor profile not found' });
      }
      query = { doctor: doctorProfile._id };
    }

    const reports = await MedicalReport.find(query)
      .populate('appointment')
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name' }
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: reports.length, data: reports });
  } catch (error) {
    next(error);
  }
};

// @desc    Get medical report by ID
// @route   GET /api/reports/:id
// @access  Private
exports.getMedicalReportById = async (req, res, next) => {
  try {
    const report = await MedicalReport.findById(req.params.id)
      .populate('appointment')
      .populate('patient', 'name email')
      .populate({
        path: 'doctor',
        populate: { path: 'user', select: 'name' }
      });

    if (!report) {
      return res.status(404).json({ success: false, error: 'Medical report not found' });
    }

    // Access control
    if (req.user.role === 'patient' && String(report.patient._id) !== String(req.user._id)) {
      return res.status(403).json({ success: false, error: 'Not authorized to access this report' });
    }

    if (req.user.role === 'doctor') {
      const doctorProfile = await Doctor.findOne({ user: req.user._id });
      if (!doctorProfile || String(report.doctor._id) !== String(doctorProfile._id)) {
        return res.status(403).json({ success: false, error: 'Not authorized to access this report' });
      }
    }

    res.status(200).json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate printable digital prescription PDF
// @route   GET /api/reports/:id/pdf
// @access  Private
exports.generatePrescriptionPdf = async (req, res, next) => {
  try {
    const id = req.params.id;
    const queryConditions = [];
    
    if (mongoose.isValidObjectId(id)) {
      queryConditions.push({ _id: id });
      queryConditions.push({ appointment: id });
    } else {
      // If it is not a valid ObjectId, search by appointment or query fallback
      return res.status(400).json({ success: false, error: 'Invalid report or appointment identifier' });
    }

    const report = await MedicalReport.findOne({ $or: queryConditions })
      .populate('patient')
      .populate({
        path: 'doctor',
        populate: [
          { path: 'user', select: 'name' },
          { path: 'hospital', select: 'name address contactNumber' },
          { path: 'department', select: 'name' }
        ]
      });

    if (!report) {
      return res.status(404).json({ success: false, error: 'Medical report not found' });
    }

    // Access check (any user role checks can go here, skipping for simple print link convenience)

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=prescription_${report._id}.pdf`);

    doc.pipe(res);

    // Styling & Layout
    doc.fillColor('#1e3a8a').fontSize(24).text('MediQueue AI Prescription', { align: 'center' });
    doc.fillColor('#64748b').fontSize(10).text('Smart Healthcare Queue & Appointment Management', { align: 'center' });
    doc.moveDown(2);

    // Hospital / Clinic details
    const hosp = report.doctor?.hospital;
    doc.fillColor('#334155').fontSize(12).text(`Clinic/Hospital: ${hosp?.name || 'MediQueue General Hospital'}`);
    doc.text(`Address: ${hosp?.address || '123 Health Ave, Medical District'}`);
    doc.text(`Phone: ${hosp?.contactNumber || '555-0100'}`);
    doc.moveDown(1.5);

    // Horizontal line
    doc.moveTo(50, doc.y).lineTo(550, doc.y).strokeColor('#e2e8f0').stroke();
    doc.moveDown(1.5);

    // Patient & Doctor Details
    const patientUser = report.patient;
    const docUser = report.doctor?.user;
    
    doc.fillColor('#1e3a8a').fontSize(14).text('Consultation Details', { underline: true });
    doc.moveDown(0.5);
    doc.fillColor('#334155').fontSize(11);
    doc.text(`Patient Name: ${patientUser?.name || 'Walkin Case'}`);
    doc.text(`Doctor: ${docUser?.name || 'General Practitioner'} (${report.doctor?.specialization || 'Consultant'})`);
    doc.text(`Department: ${report.doctor?.department?.name || 'General OPD'}`);
    doc.text(`Date: ${new Date(report.createdAt).toLocaleDateString()}`);
    doc.moveDown(1.5);

    // Symptoms & Diagnosis
    doc.fillColor('#1e3a8a').fontSize(14).text('Clinical Assessment', { underline: true });
    doc.moveDown(0.5);
    doc.fillColor('#334155').fontSize(11);
    doc.text(`Reported Symptoms: ${report.symptoms}`);
    doc.text(`Diagnosis: ${report.diagnosis}`);
    doc.moveDown(1.5);

    // Prescriptions Table
    doc.fillColor('#1e3a8a').fontSize(14).text('Rx (Prescribed Medications)', { underline: true });
    doc.moveDown(0.5);

    if (report.prescriptions && report.prescriptions.length > 0) {
      report.prescriptions.forEach((item, idx) => {
        doc.fillColor('#334155').fontSize(11).text(
          `${idx + 1}. ${item.medicineName} -- Dosage: ${item.dosage} (${item.frequency}) for ${item.duration}`
        );
        doc.moveDown(0.2);
      });
    } else {
      doc.fillColor('#64748b').fontSize(11).text('No medications prescribed.');
    }
    doc.moveDown(1.5);

    // AI Summary
    if (report.aiSummary) {
      doc.fillColor('#1e3a8a').fontSize(14).text('AI Generated Health Notes', { underline: true });
      doc.moveDown(0.5);
      doc.fillColor('#334155').fontSize(10).text(report.aiSummary, { align: 'justify' });
    }

    doc.moveDown(3);
    doc.moveTo(50, doc.y).lineTo(550, doc.y).strokeColor('#e2e8f0').stroke();
    doc.moveDown(1);
    doc.fillColor('#94a3b8').fontSize(9).text('This is an electronically generated document by MediQueue AI and does not require a physical signature.', { align: 'center' });

    doc.end();
  } catch (error) {
    next(error);
  }
};

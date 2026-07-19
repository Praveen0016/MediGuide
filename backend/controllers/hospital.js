const Hospital = require('../models/Hospital');
const Department = require('../models/Department');
const Doctor = require('../models/Doctor');

// @desc    Get all hospitals
// @route   GET /api/hospitals
// @access  Private
exports.getHospitals = async (req, res, next) => {
  try {
    const hospitals = await Hospital.find().populate('departments', 'name description');
    res.status(200).json({ success: true, count: hospitals.length, data: hospitals });
  } catch (error) {
    next(error);
  }
};

exports.getHospitalDepartments = async (req, res, next) => {
  try {
    // Find all active doctors registered at this hospital
    const doctors = await Doctor.find({ hospital: req.params.hospitalId, status: 'active' });
    
    // Extract unique department IDs
    const deptIds = [...new Set(doctors.map(d => d.department.toString()))];
    
    // Fetch department details
    const departments = await Department.find({ _id: { $in: deptIds } }).sort({ name: 1 });
    
    res.status(200).json({ success: true, count: departments.length, data: departments });
  } catch (error) {
    next(error);
  }
};

// @desc    Get doctors in a department in a hospital
// @route   GET /api/hospitals/:hospitalId/departments/:departmentId/doctors
// @access  Private
exports.getDoctorsByDepartment = async (req, res, next) => {
  try {
    const doctors = await Doctor.find({
      hospital: req.params.hospitalId,
      department: req.params.departmentId,
    }).populate('user', 'name email');
    
    res.status(200).json({ success: true, count: doctors.length, data: doctors });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all departments (general search)
// @route   GET /api/departments
// @access  Private
exports.getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find();
    res.status(200).json({ success: true, count: departments.length, data: departments });
  } catch (error) {
    next(error);
  }
};

// @desc    Get hospitals offering a specific department with active doctors
// @route   GET /api/hospitals/departments/:departmentId
// @access  Private
exports.getHospitalsByDepartment = async (req, res, next) => {
  try {
    const doctors = await Doctor.find({ department: req.params.departmentId, status: 'active' });
    const hospitalIds = [...new Set(doctors.map(d => d.hospital.toString()))];
    const hospitals = await Hospital.find({ _id: { $in: hospitalIds } });
    res.status(200).json({ success: true, count: hospitals.length, data: hospitals });
  } catch (error) {
    next(error);
  }
};

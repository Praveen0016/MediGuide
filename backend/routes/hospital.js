const express = require('express');
const {
  getHospitals,
  getHospitalDepartments,
  getDoctorsByDepartment,
  getDepartments,
  getHospitalsByDepartment,
} = require('../controllers/hospital');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect); // protect all hospital queries

router.get('/', getHospitals);
router.get('/departments', getDepartments);
router.get('/departments/:departmentId', getHospitalsByDepartment);
router.get('/:hospitalId/departments', getHospitalDepartments);
router.get('/:hospitalId/departments/:departmentId/doctors', getDoctorsByDepartment);

module.exports = router;

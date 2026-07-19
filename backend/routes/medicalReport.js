const express = require('express');
const {
  createMedicalReport,
  getMedicalReports,
  getMedicalReportById,
  generatePrescriptionPdf
} = require('../controllers/medicalReport');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect);

router.post('/', createMedicalReport);
router.get('/', getMedicalReports);
router.get('/:id', getMedicalReportById);
router.get('/:id/pdf', generatePrescriptionPdf);

module.exports = router;

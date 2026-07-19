const express = require('express');
const {
  bookAppointment,
  getAppointments,
  suggestBestSlots,
  cancelAppointment,
  rescheduleAppointment,
} = require('../controllers/appointment');
const { createMedicalReport } = require('../controllers/medicalReport');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect); // protect all appointment features

router.post('/', bookAppointment);
router.get('/', getAppointments);
router.get('/suggest', suggestBestSlots);
router.post('/reports', createMedicalReport);
router.patch('/:id/cancel', cancelAppointment);
router.patch('/:id/reschedule', rescheduleAppointment);

module.exports = router;

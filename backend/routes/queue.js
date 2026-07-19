const express = require('express');
const {
  checkInPatient,
  getLiveQueue,
  progressQueue,
  skipPatient,
  emergencyOverride,
} = require('../controllers/queue');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

router.use(protect); // protect all routing requests

router.post('/checkin', checkInPatient);
router.get('/live/:doctorId', getLiveQueue);

// doctor / admin only endpoints
router.patch('/progress', authorize('doctor', 'admin'), progressQueue);
router.patch('/skip', authorize('doctor', 'admin'), skipPatient);
router.post('/emergency', authorize('doctor', 'admin'), emergencyOverride);

module.exports = router;

const express = require('express');
const { getAdminStats } = require('../controllers/analytics');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

router.get('/', protect, authorize('admin'), getAdminStats);

module.exports = router;

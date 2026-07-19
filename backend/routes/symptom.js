const express = require('express');
const router = express.Router();
const {
  analyzeSymptoms,
  logRecommendation,
  getRecommendationHistory,
  getSymptoms,
  getAdminSettings,
  createSymptom,
  updateSymptom,
  deleteSymptom,
  createOrUpdateMapping,
  deleteMapping,
  createOrUpdateRule,
  deleteRule,
  getNavigatorStats,
} = require('../controllers/symptom');

const { protect, authorize } = require('../middlewares/auth');

// Mount general auth check
router.use(protect);

// Patient Triage routes
router.post('/analyze', analyzeSymptoms);
router.post('/recommendation', logRecommendation);
router.get('/history', getRecommendationHistory);
router.get('/', getSymptoms);

// Admin Settings & Metrics routes
router.get('/admin/settings', authorize('admin'), getAdminSettings);
router.get('/admin/stats', authorize('admin'), getNavigatorStats);
router.post('/admin/symptoms', authorize('admin'), createSymptom);
router.put('/admin/symptoms/:id', authorize('admin'), updateSymptom);
router.delete('/admin/symptoms/:id', authorize('admin'), deleteSymptom);
router.post('/admin/mappings', authorize('admin'), createOrUpdateMapping);
router.delete('/admin/mappings/:id', authorize('admin'), deleteMapping);
router.post('/admin/rules', authorize('admin'), createOrUpdateRule);
router.delete('/admin/rules/:id', authorize('admin'), deleteRule);

module.exports = router;

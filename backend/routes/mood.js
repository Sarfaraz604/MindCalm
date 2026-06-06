/**
 * Mood routes - all protected
 */
const express = require('express');
const moodController = require('../controllers/moodController');
const { protect } = require('../middleware/auth');
const {
  createMoodRules,
  updateMoodRules,
  getMoodByIdRules,
  listMoodRules,
  validate,
} = require('../validators/moodValidator');

const router = express.Router();

router.use(protect);

router.post('/', createMoodRules, validate, moodController.createMood);
router.get('/', listMoodRules, validate, moodController.listMoods);
router.get('/analytics', moodController.getAnalytics);
router.get('/:id', getMoodByIdRules, validate, moodController.getMoodById);
router.patch('/:id', updateMoodRules, validate, moodController.updateMood);
router.delete('/:id', getMoodByIdRules, validate, moodController.deleteMood);

module.exports = router;

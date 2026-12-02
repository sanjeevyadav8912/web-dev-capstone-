const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const a = require('../controllers/assignmentController');

router.use(protect);
router.get('/me', restrictTo('student'), a.mySubmissions);
router.put('/:id/grade', restrictTo('admin'), a.grade);

module.exports = router;

const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const a = require('../controllers/assignmentController');

router.use(protect);

router.route('/:id').put(restrictTo('admin'), a.update).delete(restrictTo('admin'), a.remove);
router.post('/:id/submit', restrictTo('student'), upload.single('file'), a.submit);
router.get('/:id/submissions', restrictTo('admin'), a.listSubmissions);

module.exports = router;

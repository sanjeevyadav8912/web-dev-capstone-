const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const course = require('../controllers/courseController');
const enroll = require('../controllers/enrollmentController');
const assignment = require('../controllers/assignmentController');

router.use(protect);

router.route('/').get(course.list).post(restrictTo('admin'), course.create);
router.route('/:id').get(course.get).put(restrictTo('admin'), course.update).delete(restrictTo('admin'), course.remove);

router.post('/:id/resources', restrictTo('admin'), upload.single('file'), course.addResource);
router.delete('/:id/resources/:resourceId', restrictTo('admin'), course.removeResource);

router.route('/:id/enroll').post(restrictTo('student'), enroll.enroll).delete(restrictTo('student'), enroll.unenroll);
router.put('/:id/resources/:resourceId/complete', restrictTo('student'), enroll.toggleComplete);

router.route('/:id/assignments').get(assignment.listForCourse).post(restrictTo('admin'), assignment.create);

module.exports = router;

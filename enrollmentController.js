const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.enroll = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).select('_id');
  if (!course) throw new AppError('Course not found', 404);
  if (await Enrollment.findOne({ student: req.user._id, course: course._id })) {
    throw new AppError('Already enrolled in this course', 409);
  }
  const enrollment = await Enrollment.create({ student: req.user._id, course: course._id });
  res.status(201).json({ enrollment });
});

exports.unenroll = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOneAndDelete({ student: req.user._id, course: req.params.id });
  if (!enrollment) throw new AppError('You are not enrolled in this course', 404);
  // Drop this student's submissions for the course too, so no orphaned data remains
  await Submission.deleteMany({ student: req.user._id, course: req.params.id });
  res.json({ message: 'Unenrolled' });
});

// Feature: per-resource completion tracking -> progress %
exports.toggleComplete = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).select('resources');
  if (!course) throw new AppError('Course not found', 404);
  const resource = course.resources.id(req.params.resourceId);
  if (!resource) throw new AppError('Resource not found', 404);

  const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!enrollment) throw new AppError('Enroll in this course first', 403);

  const done = enrollment.completedResources.some((id) => id.equals(resource._id));
  if (done) enrollment.completedResources.pull(resource._id);
  else enrollment.completedResources.push(resource._id);
  await enrollment.save();

  res.json({ completed: enrollment.completedResources });
});

exports.mine = asyncHandler(async (req, res) => {
  const rows = await Enrollment.find({ student: req.user._id }).populate('course', 'title category instructor resources').lean();
  res.json({ enrollments: rows.filter((r) => r.course).map(formatProgress) });
});

function formatProgress(e) {
  const ids = new Set(e.course.resources.map((r) => String(r._id)));
  const done = e.completedResources.filter((id) => ids.has(String(id))).length;
  const total = ids.size;
  return {
    courseId: e.course._id,
    title: e.course.title,
    category: e.course.category,
    instructor: e.course.instructor,
    totalResources: total,
    completedResources: done,
    progress: total ? Math.round((done / total) * 100) : 0,
  };
}
exports.formatProgress = formatProgress;

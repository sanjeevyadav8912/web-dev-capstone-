const fs = require('fs');
const path = require('path');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Course = require('../models/Course');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { requireCourseAccess } = require('../utils/access');
const { uploadDir } = require('../middleware/upload');

const dropFile = (url) => url && url.startsWith('/uploads/') && fs.unlink(path.join(uploadDir, path.basename(url)), () => {});
const pick = (body, keys) => Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

exports.listForCourse = asyncHandler(async (req, res) => {
  await requireCourseAccess(req.user, req.params.id);
  const assignments = await Assignment.find({ course: req.params.id }).sort('dueDate').lean();
  res.json({ assignments });
});

exports.create = asyncHandler(async (req, res) => {
  if (!(await Course.exists({ _id: req.params.id }))) throw new AppError('Course not found', 404);
  const data = pick(req.body || {}, ['title', 'description', 'dueDate', 'maxMarks']);
  if (data.dueDate && Number.isNaN(Date.parse(data.dueDate))) throw new AppError('Invalid due date');
  const assignment = await Assignment.create({ ...data, course: req.params.id });
  res.status(201).json({ assignment });
});

exports.update = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new AppError('Assignment not found', 404);
  Object.assign(assignment, pick(req.body || {}, ['title', 'description', 'dueDate', 'maxMarks']));
  await assignment.save();
  res.json({ assignment });
});

exports.remove = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new AppError('Assignment not found', 404);
  const subs = await Submission.find({ assignment: assignment._id }).select('fileUrl');
  subs.forEach((s) => dropFile(s.fileUrl));
  await Promise.all([Submission.deleteMany({ assignment: assignment._id }), assignment.deleteOne()]);
  res.json({ message: 'Assignment deleted' });
});

// POST /api/assignments/:id/submit  (text and/or file). Re-submitting is allowed until graded.
exports.submit = asyncHandler(async (req, res) => {
  const cleanup = () => req.file && dropFile('/uploads/' + req.file.filename);
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) throw new AppError('Assignment not found', 404);
    await requireCourseAccess(req.user, assignment.course);

    const text = (req.body.text || '').trim();
    if (!text && !req.file) throw new AppError('Provide an answer text or upload a file');

    const existing = await Submission.findOne({ assignment: assignment._id, student: req.user._id });
    if (existing && existing.marks !== null) throw new AppError('This submission has already been graded', 409);

    const now = new Date();
    const update = {
      course: assignment.course,
      text,
      submittedAt: now,
      isLate: now > assignment.dueDate, // Feature: late-submission detection
    };
    if (req.file) {
      update.fileUrl = '/uploads/' + req.file.filename;
      update.fileName = req.file.originalname;
      if (existing) dropFile(existing.fileUrl);
    }

    const submission = await Submission.findOneAndUpdate(
      { assignment: assignment._id, student: req.user._id },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    res.status(existing ? 200 : 201).json({ submission });
  } catch (err) {
    cleanup();
    throw err;
  }
});

exports.mySubmissions = asyncHandler(async (req, res) => {
  const submissions = await Submission.find({ student: req.user._id }).sort('-updatedAt').lean();
  res.json({ submissions });
});

exports.listSubmissions = asyncHandler(async (req, res) => {
  const submissions = await Submission.find({ assignment: req.params.id }).populate('student', 'name email').sort('submittedAt').lean();
  res.json({ submissions });
});

exports.grade = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.id).populate('assignment', 'maxMarks');
  if (!submission) throw new AppError('Submission not found', 404);

  const marks = Number(req.body.marks);
  const max = submission.assignment.maxMarks;
  if (req.body.marks === '' || req.body.marks === null || Number.isNaN(marks) || marks < 0 || marks > max) {
    throw new AppError(`Marks must be a number between 0 and ${max}`);
  }

  submission.marks = marks;
  submission.feedback = (req.body.feedback || '').trim().slice(0, 1000);
  submission.gradedAt = new Date();
  await submission.save();
  res.json({ submission });
});

const fs = require('fs');
const path = require('path');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadDir } = require('../middleware/upload');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pick = (body, keys) => Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
const removeFile = (url) => {
  if (url && url.startsWith('/uploads/')) fs.unlink(path.join(uploadDir, path.basename(url)), () => {});
};

// GET /api/courses?q=&category=&page=&limit=
exports.list = asyncHandler(async (req, res) => {
  const { q, category } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 50);

  const filter = {};
  if (typeof q === 'string' && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { instructor: rx }];
  }
  if (typeof category === 'string' && category) filter.category = category;

  const [courses, total, categories] = await Promise.all([
    Course.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
    Course.countDocuments(filter),
    Course.distinct('category'),
  ]);

  let enrolled = new Set();
  if (req.user.role === 'student') {
    const rows = await Enrollment.find({ student: req.user._id }).select('course');
    enrolled = new Set(rows.map((r) => String(r.course)));
  }

  res.json({
    courses: courses.map(({ resources, ...c }) => ({ ...c, resourceCount: resources.length, enrolled: enrolled.has(String(c._id)) })),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
    categories: categories.sort(),
  });
});

// GET /api/courses/:id  (resources only visible to admins and enrolled students)
exports.get = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).lean();
  if (!course) throw new AppError('Course not found', 404);

  const enrollment = req.user.role === 'student' ? await Enrollment.findOne({ student: req.user._id, course: course._id }) : null;
  const canAccess = req.user.role === 'admin' || !!enrollment;

  res.json({
    course: { ...course, resources: canAccess ? course.resources : [], resourceCount: course.resources.length },
    enrolled: !!enrollment,
    canAccess,
    completed: enrollment ? enrollment.completedResources : [],
  });
});

exports.create = asyncHandler(async (req, res) => {
  const data = pick(req.body || {}, ['title', 'description', 'category', 'instructor']);
  const course = await Course.create({ ...data, instructor: data.instructor || req.user.name, createdBy: req.user._id });
  res.status(201).json({ course });
});

exports.update = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found', 404);
  Object.assign(course, pick(req.body || {}, ['title', 'description', 'category', 'instructor']));
  await course.save(); // runs schema validators
  res.json({ course });
});

exports.remove = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found', 404);

  const subs = await Submission.find({ course: course._id }).select('fileUrl');
  subs.forEach((s) => removeFile(s.fileUrl));
  course.resources.forEach((r) => r.kind === 'file' && removeFile(r.url));

  await Promise.all([
    Enrollment.deleteMany({ course: course._id }),
    Assignment.deleteMany({ course: course._id }),
    Submission.deleteMany({ course: course._id }),
    course.deleteOne(),
  ]);
  res.json({ message: 'Course and related data deleted' });
});

// POST /api/courses/:id/resources  (multipart "file" OR body.link)
exports.addResource = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    if (req.file) removeFile('/uploads/' + req.file.filename);
    throw new AppError('Course not found', 404);
  }

  const title = (req.body.title || '').trim();
  if (title.length < 2) {
    if (req.file) removeFile('/uploads/' + req.file.filename);
    throw new AppError('Resource title is required');
  }

  let resource;
  if (req.file) {
    resource = { title, kind: 'file', url: '/uploads/' + req.file.filename, originalName: req.file.originalname };
  } else if (/^https?:\/\/\S+$/i.test(req.body.link || '')) {
    resource = { title, kind: 'link', url: req.body.link.trim() };
  } else {
    throw new AppError('Upload a file or provide a valid http(s) link');
  }

  course.resources.push(resource);
  await course.save();
  res.status(201).json({ resources: course.resources });
});

exports.removeResource = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found', 404);
  const resource = course.resources.id(req.params.resourceId);
  if (!resource) throw new AppError('Resource not found', 404);

  if (resource.kind === 'file') removeFile(resource.url);
  resource.deleteOne();
  await course.save();
  await Enrollment.updateMany({ course: course._id }, { $pull: { completedResources: resource._id } });
  res.json({ resources: course.resources });
});

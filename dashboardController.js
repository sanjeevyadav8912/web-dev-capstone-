const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const asyncHandler = require('../utils/asyncHandler');
const { formatProgress } = require('./enrollmentController');

exports.student = asyncHandler(async (req, res) => {
  const studentId = req.user._id;
  const rows = await Enrollment.find({ student: studentId }).populate('course', 'title category instructor resources').lean();
  const courses = rows.filter((r) => r.course).map(formatProgress);
  const courseIds = courses.map((c) => c.courseId);

  const [assignments, submissions] = await Promise.all([
    Assignment.find({ course: { $in: courseIds } }).populate('course', 'title').lean(),
    Submission.find({ student: studentId }).populate({ path: 'assignment', select: 'title maxMarks', populate: { path: 'course', select: 'title' } }).sort('-updatedAt').lean(),
  ]);

  const submitted = new Set(submissions.map((s) => String(s.assignment && s.assignment._id)));
  const now = new Date();
  const pending = assignments
    .filter((a) => !submitted.has(String(a._id)))
    .map((a) => ({ id: a._id, title: a.title, course: a.course.title, courseId: a.course._id, dueDate: a.dueDate, overdue: a.dueDate < now }))
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const graded = submissions.filter((s) => s.marks !== null && s.assignment);
  const averageScore = graded.length
    ? Math.round(graded.reduce((sum, s) => sum + (s.marks / s.assignment.maxMarks) * 100, 0) / graded.length)
    : null;

  res.json({
    stats: {
      enrolledCourses: courses.length,
      averageProgress: courses.length ? Math.round(courses.reduce((s, c) => s + c.progress, 0) / courses.length) : 0,
      pendingAssignments: pending.length,
      averageScore,
    },
    courses,
    pending,
    recentGrades: graded.slice(0, 5).map((s) => ({
      id: s._id, assignment: s.assignment.title, course: s.assignment.course && s.assignment.course.title,
      marks: s.marks, maxMarks: s.assignment.maxMarks, feedback: s.feedback, isLate: s.isLate,
    })),
  });
});

exports.admin = asyncHandler(async (req, res) => {
  const [courses, students, enrollments, toGrade, recent] = await Promise.all([
    Course.countDocuments(),
    User.countDocuments({ role: 'student' }),
    Enrollment.countDocuments(),
    Submission.countDocuments({ marks: null }),
    Submission.find({ marks: null }).sort('-submittedAt').limit(8).populate('student', 'name').populate('assignment', 'title').lean(),
  ]);
  res.json({
    stats: { courses, students, enrollments, toGrade },
    awaitingGrading: recent.filter((s) => s.assignment).map((s) => ({
      id: s._id, student: s.student && s.student.name, assignment: s.assignment.title,
      courseId: s.course, submittedAt: s.submittedAt, isLate: s.isLate,
    })),
  });
});

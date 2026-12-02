const Enrollment = require('../models/Enrollment');
const AppError = require('./AppError');

// Returns the student's enrollment, or null for admins (who may access everything).
// Throws 403 if a student is not enrolled.
async function requireCourseAccess(user, courseId) {
  if (user.role === 'admin') return null;
  const enrollment = await Enrollment.findOne({ student: user._id, course: courseId });
  if (!enrollment) throw new AppError('Enroll in this course to access it', 403);
  return enrollment;
}

module.exports = { requireCourseAccess };

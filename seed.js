// Usage: npm run seed   (WARNING: wipes all collections)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Course, Enrollment, Assignment, Submission].map((m) => m.deleteMany({})));

  const hash = (p) => bcrypt.hash(p, 10);
  const admin = await User.create({ name: 'Admin Instructor', email: 'admin@lms.com', password: await hash('Admin@123'), role: 'admin' });
  const student = await User.create({ name: 'Demo Student', email: 'student@lms.com', password: await hash('Student@123'), role: 'student' });

  const day = 86400000;
  const courses = await Course.create([
    {
      title: 'Web Development Fundamentals', category: 'Programming', instructor: admin.name, createdBy: admin._id,
      description: 'HTML, CSS and JavaScript from scratch: build and deploy your first responsive website.',
      resources: [
        { title: 'MDN: HTML basics', kind: 'link', url: 'https://developer.mozilla.org/en-US/docs/Learn/HTML' },
        { title: 'MDN: CSS first steps', kind: 'link', url: 'https://developer.mozilla.org/en-US/docs/Learn/CSS' },
        { title: 'MDN: JavaScript basics', kind: 'link', url: 'https://developer.mozilla.org/en-US/docs/Learn/JavaScript' },
      ],
    },
    {
      title: 'Database Design with MongoDB', category: 'Databases', instructor: admin.name, createdBy: admin._id,
      description: 'Model data with Mongoose schemas, indexes and relationships; practise CRUD and aggregation.',
      resources: [{ title: 'MongoDB University', kind: 'link', url: 'https://learn.mongodb.com/' }],
    },
    {
      title: 'Data Structures and Algorithms', category: 'Computer Science', instructor: admin.name, createdBy: admin._id,
      description: 'Arrays, linked lists, trees, graphs, sorting and searching with complexity analysis.',
      resources: [{ title: 'Big-O cheat sheet', kind: 'link', url: 'https://www.bigocheatsheet.com/' }],
    },
  ]);

  const [a1] = await Assignment.create([
    { course: courses[0]._id, title: 'Build a personal portfolio page', description: 'Create a responsive one-page portfolio using HTML and CSS.', dueDate: new Date(Date.now() + 7 * day), maxMarks: 50 },
    { course: courses[0]._id, title: 'JavaScript quiz app', description: 'Build a small quiz app using the DOM and events.', dueDate: new Date(Date.now() - 2 * day), maxMarks: 100 },
    { course: courses[1]._id, title: 'Schema design exercise', description: 'Design Mongoose schemas for a library system.', dueDate: new Date(Date.now() + 10 * day), maxMarks: 100 },
  ]);

  await Enrollment.create({ student: student._id, course: courses[0]._id, completedResources: [courses[0].resources[0]._id] });
  await Submission.create({ assignment: a1._id, course: courses[0]._id, student: student._id, text: 'Portfolio: https://example.com/demo', marks: 42, feedback: 'Good layout, improve accessibility.', gradedAt: new Date() });

  console.log('Seeded.\n  admin:   admin@lms.com / Admin@123\n  student: student@lms.com / Student@123');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });

const express = require('express');
const { protect, restrictTo } = require('../middleware/auth');
const enroll = require('../controllers/enrollmentController');
const dash = require('../controllers/dashboardController');

const enrollments = express.Router();
enrollments.get('/me', protect, restrictTo('student'), enroll.mine);

const dashboard = express.Router();
dashboard.get('/student', protect, restrictTo('student'), dash.student);
dashboard.get('/admin', protect, restrictTo('admin'), dash.admin);

module.exports = { enrollments, dashboard };

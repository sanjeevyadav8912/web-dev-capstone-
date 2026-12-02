const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { uploadDir } = require('./middleware/upload');
const errorHandler = require('./middleware/errorHandler');
const misc = require('./routes/miscRoutes');

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/courses', require('./routes/courseRoutes'));
app.use('/api/assignments', require('./routes/assignmentRoutes'));
app.use('/api/submissions', require('./routes/submissionRoutes'));
app.use('/api/enrollments', misc.enrollments);
app.use('/api/dashboard', misc.dashboard);

// Uploaded files get random names. Forced download avoids rendering uploaded HTML/SVG in our origin.
app.use('/uploads', express.static(uploadDir, { setHeaders: (res) => res.set('Content-Disposition', 'attachment') }));

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// In production the built React app is served by Express (single deployment)
const dist = path.join(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|uploads).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);
module.exports = app;

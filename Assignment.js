const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 2000 },
    dueDate: { type: Date, required: [true, 'Due date is required'] },
    maxMarks: { type: Number, required: true, min: 1, max: 1000, default: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Assignment', assignmentSchema);

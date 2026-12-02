const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  kind: { type: String, enum: ['file', 'link'], required: true },
  url: { type: String, required: true },
  originalName: String,
  addedAt: { type: Date, default: Date.now },
});

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: 10, maxlength: 2000 },
    category: { type: String, required: [true, 'Category is required'], trim: true, minlength: 2, maxlength: 40 },
    instructor: { type: String, required: true, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resources: [resourceSchema],
  },
  { timestamps: true }
);

courseSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Course', courseSchema);

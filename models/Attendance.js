const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  joinedAt: { type: Date, default: Date.now },
  leftAt: { type: Date },
  currentlyActive: { type: Boolean, default: true }
});

// Index for faster queries
AttendanceSchema.index({ roomId: 1, studentId: 1, currentlyActive: 1 });

module.exports = mongoose.model('Attendance', AttendanceSchema);

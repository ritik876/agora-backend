const Room = require('../models/Room');
const User = require('../models/User');

exports.createRoom = async (req, res) => {
  const { title, teacherId, scheduleTime } = req.body;

  try {
    // Verify teacherId corresponds to a user with role 'teacher'
    const user = await User.findById(teacherId);
    if (!user) return res.status(404).json({ error: 'Teacher user not found' });
    if (user.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can create rooms' });
    }

    const room = new Room({ title, teacherId, scheduleTime });
    await room.save();
    res.status(201).json(room);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// Get all rooms (for students to see available classes)
exports.getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.find().populate('teacherId', 'name email').sort({ createdAt: -1 });
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get rooms by teacher ID
exports.getRoomsByTeacher = async (req, res) => {
  const { teacherId } = req.params;
  try {
    const rooms = await Room.find({ teacherId }).sort({ createdAt: -1 });
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


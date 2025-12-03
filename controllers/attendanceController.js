const Attendance = require('../models/Attendance');

// ✅ Log student join
exports.logJoin = async (req, res) => {
  const { roomId, studentId } = req.body;
  try {
    console.log(`[ATTENDANCE] Join - Room: ${roomId}, Student: ${studentId}`);
    
    const attendance = new Attendance({ 
      roomId, 
      studentId, 
      joinedAt: new Date(),
      currentlyActive: true
    });
    
    await attendance.save();
    
    // Populate student details
    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('studentId', 'name email');
    
    // ✅ EMIT SOCKET EVENT for real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(roomId).emit('attendance-update', { 
        type: 'join', 
        data: populatedAttendance 
      });
      console.log(`[SOCKET] ⚡ Emitted join event to room: ${roomId}`);
    }
    
    console.log('[ATTENDANCE] ✅ Join marked successfully');
    res.status(201).json(populatedAttendance);
  } catch (err) {
    console.error('[ATTENDANCE] Join error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ✅ FIXED: Log student leave with proper debugging
exports.logLeave = async (req, res) => {
  try {
    let roomId, studentId;
    
    // Handle FormData/URLEncoded or JSON
    if (req.is('multipart/form-data') || req.is('application/x-www-form-urlencoded')) {
      roomId = req.body.roomId;
      studentId = req.body.studentId;
      console.log('[ATTENDANCE] Processing FormData/URLEncoded request');
    } else {
      ({ roomId, studentId } = req.body);
      console.log('[ATTENDANCE] Processing JSON request');
    }

    console.log(`[ATTENDANCE] 🚪 Leave request received:`);
    console.log(`  - roomId: ${roomId}`);
    console.log(`  - studentId: ${studentId}`);

    // ✅ CRITICAL: Update ALL active sessions for this student in this room
    const updateResult = await Attendance.updateMany(
      { 
        roomId, 
        studentId, 
        currentlyActive: true 
      },
      { 
        $set: {
          leftAt: new Date(),
          currentlyActive: false
        }
      }
    );

    console.log(`[ATTENDANCE] 📝 Update result:`, {
      matched: updateResult.matchedCount,
      modified: updateResult.modifiedCount
    });

    if (updateResult.matchedCount === 0) {
      console.log('[ATTENDANCE] ⚠️ No active session found to update');
      return res.status(404).json({ 
        error: 'No active session found',
        roomId,
        studentId
      });
    }

    if (updateResult.modifiedCount === 0) {
      console.log('[ATTENDANCE] ⚠️ Sessions matched but not modified (already inactive?)');
    }

    // ✅ Fetch the updated record to confirm and return
    const updatedAttendance = await Attendance.findOne({ 
      roomId, 
      studentId 
    })
    .sort({ joinedAt: -1 })
    .populate('studentId', 'name email');

    console.log(`[ATTENDANCE] ✅ Updated record:`, {
      _id: updatedAttendance?._id,
      currentlyActive: updatedAttendance?.currentlyActive,
      leftAt: updatedAttendance?.leftAt
    });

    // ✅ EMIT SOCKET EVENT
    const io = req.app.get('io');
    if (io) {
      io.to(roomId).emit('attendance-update', { 
        type: 'leave', 
        data: updatedAttendance 
      });
      
      console.log(`[SOCKET] ⚡ Emitted leave event to room: ${roomId}`);
    } else {
      console.error('[SOCKET] ❌ Socket.IO instance not found!');
    }

    console.log('[ATTENDANCE] ✅ Leave marked successfully');
    
    res.status(200).json({ 
      message: 'Leave marked successfully', 
      attendance: updatedAttendance,
      modifiedCount: updateResult.modifiedCount
    });

  } catch (error) {
    console.error('[ATTENDANCE] ❌ Leave error:', error);
    res.status(500).json({ error: error.message });
  }
};


// ✅ Get attendance for a room
exports.getAttendance = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    console.log(`[ATTENDANCE] Fetching records for room: ${roomId}`);
    
    const attendanceRecords = await Attendance.find({ roomId })
      .populate('studentId', 'name email')
      .sort({ joinedAt: -1 });
    
    const activeCount = attendanceRecords.filter(r => r.currentlyActive).length;
    console.log(`[ATTENDANCE] Found ${attendanceRecords.length} records (${activeCount} currently active)`);
    
    res.json(attendanceRecords);
  } catch (err) {
    console.error('[ATTENDANCE] Fetch error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ✅ Check if user is currently active in a room (minimal response)
exports.checkUserStatus = async (req, res) => {
  try {
    const { roomId, studentId } = req.params;
    
    console.log(`[ATTENDANCE] Checking status - Room: ${roomId}, Student: ${studentId}`);
    
    // Check if there's an active session
    const activeSession = await Attendance.findOne({ 
      roomId, 
      studentId, 
      currentlyActive: true 
    });

    const isActive = !!activeSession; // Convert to boolean
    
    console.log(`[ATTENDANCE] Student is ${isActive ? 'ACTIVE' : 'NOT ACTIVE'}`);
    
    res.json({ isActive });

  } catch (err) {
    console.error('[ATTENDANCE] Status check error:', err);
    res.status(500).json({ error: err.message });
  }
};

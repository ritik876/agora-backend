require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const roomRoutes = require('./routes/roomRoutes');
const attendance = require('./routes/attendanceRoutes');
const rtctokenRoutes = require('./routes/tokenRoutes');
const chatRoutes = require('./routes/chatRoutes');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e8
});

// Connect to database
connectDB();

// Enhanced CORS
app.use(cors());

// Parse JSON and URL-encoded bodies
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Attach io to app BEFORE routes
app.set('io', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/room', roomRoutes);
app.use('/attendance', attendance);
app.use('/token', rtctokenRoutes);
app.use('/chat', chatRoutes);

// Track cohosts per room
const cohostList = {};



io.on('connection', (socket) => {
  console.log('🟢 Socket connected:', socket.id);

  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    console.log(`👤 ${socket.id} joined room: ${roomId}`);
    socket.emit('room-joined', { roomId, socketId: socket.id });
  });

  socket.on('leave-room', (roomId) => {
    socket.leave(roomId);
    console.log(`👋 ${socket.id} left room: ${roomId}`);
  });

  socket.on('check-student-status', async ({ roomId, studentId }) => {
    try {
      const Attendance = require('./models/Attendance');
      const mongoose = require('mongoose');

      const roomObjectId = mongoose.Types.ObjectId.isValid(roomId) 
        ? new mongoose.Types.ObjectId(roomId) 
        : roomId;
      const studentObjectId = mongoose.Types.ObjectId.isValid(studentId)
        ? new mongoose.Types.ObjectId(studentId)
        : studentId;

      const activeSession = await Attendance.findOne({ 
        roomId: roomObjectId, 
        studentId: studentObjectId, 
        currentlyActive: true 
      });

      const isActive = !!activeSession;

      socket.emit('student-status-response', {
        studentId,
        isActive,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('[SOCKET] Status check error:', error);
      socket.emit('student-status-error', { studentId, error: error.message });
    }
  });

  socket.on('check-all-students-status', async ({ roomId, studentIds }) => {
    try {
      const Attendance = require('./models/Attendance');

      const activeSessions = await Attendance.find({
        roomId,
        studentId: { $in: studentIds },
        currentlyActive: true
      }).select('studentId');

      const activeStudentIds = activeSessions.map(s => s.studentId.toString());

      const statusMap = {};
      studentIds.forEach(id => {
        statusMap[id] = activeStudentIds.includes(id);
      });

      socket.emit('all-students-status-response', {
        roomId,
        statusMap,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('[SOCKET] Bulk status check error:', error);
      socket.emit('all-students-status-error', { roomId, error: error.message });
    }
  });

  // Chat message handler
  socket.on('send-message', async (data) => {
    try {
      const ChatMessage = require('./models/ChatMessage');

      console.log('[CHAT] 💬 Message received:', {
        roomId: data.roomId,
        senderId: data.senderId,
        senderName: data.senderName,
        message: data.message
      });

      const chatMessage = new ChatMessage({
        roomId: data.roomId,
        senderId: data.senderId,
        senderName: data.senderName,
        message: data.message
      });
      
      await chatMessage.save();

      const messageData = {
        _id: chatMessage._id,
        roomId: chatMessage.roomId,
        senderId: chatMessage.senderId,
        senderName: chatMessage.senderName,
        message: chatMessage.message,
        createdAt: chatMessage.createdAt
      };
      
      io.to(data.roomId).emit('new-message', messageData);
      console.log(`[CHAT] ✅ Message broadcasted to room ${data.roomId}`);
    } catch (error) {
      console.error('[CHAT] ❌ Error saving message:', error);
      socket.emit('message-error', { error: 'Failed to send message' });
    }
  });

  socket.on('disconnect', (reason) => {
    console.log('🔴 Socket disconnected:', socket.id, 'Reason:', reason);
  });

  socket.on('error', (error) => {
    console.error('❌ Socket error:', socket.id, error);
  });

  // Teacher muting & video status forwarding
  socket.on('teacher-audio-status', ({ roomId, isMuted }) => {
    console.log('[TEACHER] Audio status:', isMuted ? 'muted' : 'unmuted');
    socket.to(roomId).emit('teacher-audio-status', { isMuted });
  });

  socket.on('teacher-video-status', ({ roomId, isOff }) => {
    console.log('[TEACHER] Video status:', isOff ? 'off' : 'on');
    socket.to(roomId).emit('teacher-video-status', { isOff });
  });

  socket.on('teacher-screen-status', ({ roomId, isSharing }) => {
    console.log('[TEACHER] Screen share:', isSharing ? 'started' : 'stopped');
    socket.to(roomId).emit('teacher-screen-status', { isSharing });
  });

  // Co-host Feature
  socket.on('request-cohost', ({ roomId, studentId, studentName }) => {
    console.log(`[COHOST] ${studentName} requested co-host in ${roomId}`);
    socket.to(roomId).emit('cohost-request', { studentId, studentName });
  });

  socket.on('accept-cohost', ({ roomId, studentId, studentName }) => {
    console.log(`[COHOST] Teacher accepted ${studentName}`);
    

    cohostList[roomId] = cohostList[roomId] || [];
    if (!cohostList[roomId].includes(studentId)) {
      cohostList[roomId].push(studentId);
    }

    socket.to(studentId).emit('cohost-accepted', { role: 'publisher', roomId });

    io.to(roomId).emit('cohost-status-update', {
      roomId,
      cohosts: cohostList[roomId],
      action: 'added',
      studentId,
      studentName
    });
  });

  socket.on('reject-cohost', ({ roomId, studentId }) => {
    console.log(`[COHOST] Teacher rejected cohost request`);
    socket.to(studentId).emit('cohost-rejected');
  });

  socket.on('leave-cohost', ({ roomId, studentId }) => {
    console.log(`[COHOST] ${studentId} left cohost role`);
    cohostList[roomId] = cohostList[roomId]?.filter(id => id !== studentId) || [];

    io.to(roomId).emit('cohost-status-update', {
      roomId,
      cohosts: cohostList[roomId],
      action: 'removed',
      studentId
    });
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({ error: 'Internal server error', message: process.env.NODE_ENV === 'development' ? err.message : undefined });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`⚡ Socket.IO enabled on http://localhost:${PORT}`);
  console.log(`📡 CORS enabled for http://localhost:3000`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('⚠️  SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

module.exports = { app, io, server };

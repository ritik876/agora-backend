const express = require('express');
const router = express.Router();
const { logJoin, logLeave, getAttendance, checkUserStatus } = require('../controllers/attendanceController');

router.post('/join', logJoin);
router.post('/leave', logLeave);
router.get('/:roomId', getAttendance);
router.get('/status/:roomId/:studentId', checkUserStatus); // ✅ NEW: Check user status

module.exports = router;

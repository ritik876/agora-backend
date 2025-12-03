// routes/roomRoutes.js
const express = require('express');
const router = express.Router();
const { createRoom ,getAllRooms,getRoomsByTeacher} = require('../controllers/roomController');

router.post('/', createRoom);
router.get('/', getAllRooms);
router.get('/teacher/:teacherId', getRoomsByTeacher);

module.exports = router;

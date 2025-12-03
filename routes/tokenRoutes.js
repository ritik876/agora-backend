// routes/tokenRoutes.js
const express = require('express');
const router = express.Router();
const { getRtcToken } = require('../controllers/tokenController');

router.post('/rtc', getRtcToken);

module.exports = router;

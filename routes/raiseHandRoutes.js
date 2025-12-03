const express = require('express');
const router = express.Router();
const { raiseHand, getRequests, approveRequest, rejectRequest } = require('../controllers/raiseHandController');

router.post('/raise-hand', raiseHand);
router.get('/raise-hand/:roomId', getRequests);
router.post('/raise-hand/approve', approveRequest);
router.post('/raise-hand/reject', rejectRequest);

module.exports = router;

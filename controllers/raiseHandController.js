const RaiseHand = require('../models/RaiseHand');

// Student raises hand
exports.raiseHand = async (req, res) => {
  const { roomId, studentId } = req.body;
  try {
    const existingRequest = await RaiseHand.findOne({ roomId, studentId, status: 'pending' });
    if (existingRequest) return res.status(400).json({ error: 'Raise hand request already pending' });

    const raiseHand = new RaiseHand({ roomId, studentId });
    await raiseHand.save();
    res.status(201).json(raiseHand);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Teacher gets all pending raise hand requests
exports.getRequests = async (req, res) => {
  const { roomId } = req.params;
  try {
    const requests = await RaiseHand.find({ roomId, status: 'pending' }).populate('studentId', 'name email');
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Teacher approves a raise hand
exports.approveRequest = async (req, res) => {
  const { roomId, studentId } = req.body;
  try {
    const request = await RaiseHand.findOneAndUpdate(
      { roomId, studentId, status: 'pending' },
      { status: 'approved', respondedAt: new Date() },
      { new: true }
    );
    if (!request) return res.status(404).json({ error: 'Request not found' });
    res.json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Teacher rejects a raise hand
exports.rejectRequest = async (req, res) => {
  const { roomId, studentId } = req.body;
  try {
    const request = await RaiseHand.findOneAndUpdate(
      { roomId, studentId, status: 'pending' },
      { status: 'rejected', respondedAt: new Date() },
      { new: true }
    );
    if (!request) return res.status(404).json({ error: 'Request not found' });
    res.json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const ChatMessage = require('../models/ChatMessage');

// Send a message (HTTP fallback)
exports.sendMessage = async (req, res) => {
  const { roomId, senderId, senderName, message } = req.body;
  try {
    const chatMessage = new ChatMessage({ roomId, senderId, senderName, message });
    await chatMessage.save();
    res.status(201).json(chatMessage);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get last 50 messages of a room (for initial load)
exports.getMessages = async (req, res) => {
  const { roomId } = req.params;
  try {
    const messages = await ChatMessage.find({ roomId })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('senderId', 'name');
    
    // Reverse to show oldest first (chronological order)
    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

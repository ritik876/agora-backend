const generateRtcToken = require('../utils/generateAgoraToken');

exports.getRtcToken = (req, res) => {
  const { channelName, uid, role = 'subscriber' } = req.body;

  console.log('--- /token/rtc request ---');
  console.log('Body:', req.body);
  console.log('AGORA_APP_ID:', !!process.env.AGORA_APP_ID);
  console.log('AGORA_CERTIFICATE exists:', !!process.env.AGORA_CERTIFICATE);

  if (!channelName || !uid) {
    return res.status(400).json({ error: 'channelName and uid are required' });
  }

  try {
    // ✅ Map role to Agora privilege (1=subscriber, 2=publisher)
    const privilege = role === 'publisher' ? 2 : 1;
    
    const token = generateRtcToken(channelName, uid, privilege);
    console.log(`[TOKEN] Generated for UID ${uid}: ${role} (${privilege}) - ${token.substring(0, 20)}...`);
    
    res.json({ token });
  } catch (e) {
    console.error('Token generation error:', e);
    res.status(500).json({ error: 'Failed to generate token' });
  }
};

const User = require('../models/User');
const crypto = require('crypto'); // Node built-in module for random bytes

const generateRandomToken = () => {
  return crypto.randomBytes(32).toString('hex'); // 64 char hex string
};

exports.signup = async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ error: 'Email already registered' });

    user = new User({ name, email, password, role });
    await user.save();

    const token = generateRandomToken();
    // Optionally you can store this token with the user if you want persistent sessions

    res.status(201).json({ token, user: { id: user._id, name, email, role } });
  } catch (err) {
    console.log(err)
    res.status(500).json({ error: 'Server error' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

    const token = generateRandomToken();
    // Optionally store the token for session verification

    res.json({ token, user: { id: user._id, name: user.name, email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

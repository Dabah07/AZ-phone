const User = require('../models/User');

exports.makeAdmin = async (req, res, next) => {
  try {
    const secretHeader = req.headers['x-admin-secret'];
    const secretBody = req.body && req.body.secret;
    const provided = secretHeader || secretBody;

    if (!process.env.ADMIN_SECRET) {
      return res.status(500).json({ message: 'ADMIN_SECRET not configured on server' });
    }

    if (!provided || provided !== process.env.ADMIN_SECRET) {
      return res.status(403).json({ message: 'Invalid admin secret' });
    }

    const { userId, email } = req.body;
    if (!userId && !email) return res.status(400).json({ message: 'userId or email is required' });

    const user = userId ? await User.findById(userId) : await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.role = 'admin';
    await user.save();

    return res.json({ message: 'User promoted to admin', user: { id: user._id, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
};

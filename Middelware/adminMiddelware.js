module.exports = (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthenticated' });
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden: admin only' });
    next();
  } catch (err) {
    next(err);
  }
};

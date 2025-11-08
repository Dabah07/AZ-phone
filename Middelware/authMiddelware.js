const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
    try {
        const header = req.headers.authorization;
        if (!header) return res.status(401).json({ message: 'No authorization header' });

        const parts = header.split(' ');
        if (parts.length !== 2) return res.status(401).json({ message: 'Invalid authorization header' });

        const token = parts[1];
        let payload;
        try {
            payload = jwt.verify(token, process.env.APP_SECRET);
        } catch (err) {
            return res.status(401).json({ message: 'Invalid or expired token' });
        }

        const user = await User.findById(payload.id);
        if (!user) return res.status(401).json({ message: 'User not found' });

        req.user = user;
        next();
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Auth middleware error' });
    }
};
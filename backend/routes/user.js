const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

// Helper to get db
const getDb = () => {
    return require('../server')();
};

// Middleware to verify JWT
const verifyToken = (req, res, next) => {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ message: 'Authentication required. No balance without login.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            if (err.name === 'TokenExpiredError') {
                return res.status(401).json({ message: 'Token expired. Please login again.' });
            }
            return res.status(401).json({ message: 'Invalid token. Please login again.' });
        }
        req.user = decoded;
        next();
    });
};

// Check Balance Route
router.get('/check-balance', verifyToken, async (req, res) => {
    const username = req.user.username;
    const db = await getDb();

    try {
        const user = await db.get('SELECT balance FROM KodUser WHERE username = ?', [username]);

        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        res.status(200).json({ balance: user.balance });
    } catch (err) {
        console.error('Balance query error:', err);
        res.status(500).json({ message: 'Error fetching balance.' });
    }
});

module.exports = router;

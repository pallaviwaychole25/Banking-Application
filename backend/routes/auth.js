const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Helper to get db
const getDb = () => {
    return require('../server')();
};

// Registration Route
router.post('/register', async (req, res) => {
    const { uid, username, password, email, phone, role } = req.body;
    const db = await getDb();

    if (role !== 'Customer') {
        return res.status(400).json({ message: 'Only Customer role is allowed for registration.' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const query = 'INSERT INTO KodUser (uid, username, password, email, phone, role, balance) VALUES (?, ?, ?, ?, ?, ?, ?)';
        const balance = 100000;

        await db.run(query, [uid, username, hashedPassword, email, phone, role, balance]);
        res.status(201).json({ message: 'Registration successful. Redirecting to login...' });
    } catch (err) {
        console.error('Error during registration:', err);
        res.status(500).json({ message: 'Registration failed. Username or Email might already exist.' });
    }
});

// Login Route
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const db = await getDb();

    try {
        const user = await db.get('SELECT * FROM KodUser WHERE username = ?', [username]);

        if (!user) {
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        // Generate JWT
        const token = jwt.sign(
            { username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h', subject: user.username }
        );

        // Store Token in DB
        const expiry = new Date(Date.now() + 3600000).toISOString();
        await db.run('INSERT INTO UserToken (token, uid, expiry) VALUES (?, ?, ?)', [token, user.uid, expiry]);

        // Send token in cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: false, // Set to true if using HTTPS
            maxAge: 3600000 // 1 hour
        });

        res.status(200).json({ message: 'Login successful.', redirect: '/userdashboard' });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Internal server error.' });
    }
});

module.exports = router;

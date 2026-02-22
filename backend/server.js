const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bodyParser = require('body-parser');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: true, // Allow all origins for local testing
    credentials: true
}));
app.use(bodyParser.json());
app.use(cookieParser());

// Serve static files from the 'frontend' directory
app.use(express.static(path.join(__dirname, '../frontend')));

// Request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Database Connection (SQLite)
let db;
(async () => {
    db = await open({
        filename: path.join(__dirname, 'database.sqlite'),
        driver: sqlite3.Database
    });

    console.log('Connected to SQLite database');

    // Create Tables
    await db.exec(`
        CREATE TABLE IF NOT EXISTS KodUser (
            uid TEXT PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            balance REAL DEFAULT 100000.00,
            phone TEXT,
            role TEXT DEFAULT 'Customer'
        )
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS UserToken (
            tid INTEGER PRIMARY KEY AUTOINCREMENT,
            token TEXT NOT NULL,
            uid TEXT,
            expiry DATETIME,
            FOREIGN KEY (uid) REFERENCES KodUser(uid)
        )
    `);

    // Attach db to app for routes
    app.set('db', db);

    // Routes
    const authRoutes = require('./routes/auth');
    const userRoutes = require('./routes/user');

    app.use('/api/auth', authRoutes);
    app.use('/api/user', userRoutes);

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
})();

module.exports = () => app.get('db'); // Helper to get db instance

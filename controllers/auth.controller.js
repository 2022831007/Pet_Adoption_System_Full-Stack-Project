const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

// POST /api/auth/register
// Anyone can self-register as an adopter. Staff/manager accounts can
// also be created this way for the demo — lock this down with an
// invite code or an admin-only route before using in production.
async function register(req, res) {
  try {
    const { username, password, role, name, email, phone, address } = req.body;

    if (!username || !password || !name || !email || !phone) {
      return res.status(400).json({ message: 'Please fill in all required fields' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Username or email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const finalRole = ['staff', 'manager', 'adopter'].includes(role) ? role : 'adopter';

    const [result] = await pool.query(
      `INSERT INTO users (username, password_hash, role, name, email, phone, address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [username, passwordHash, finalRole, name, email, phone, address || null]
    );

    // If they registered as an adopter, also create the matching adopters record
    // so they immediately show up in staff's Adopters table.
    if (finalRole === 'adopter') {
      await pool.query(
        `INSERT INTO adopters (user_id, name, phone, email, address) VALUES (?, ?, ?, ?, ?)`,
        [result.insertId, name, phone, email, address || '']
      );
    }

    return res.status(201).json({ message: 'Registration successful', userId: result.insertId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error during registration' });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error during login' });
  }
}

// GET /api/auth/me  — returns the currently logged-in user (from the token)
async function me(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, role, name, email, phone, address FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ message: 'User not found' });
    return res.json(rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { register, login, me };

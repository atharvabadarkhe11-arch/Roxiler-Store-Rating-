const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/db');
const {
  validate,
  nameValidation,
  emailValidation,
  passwordValidation,
  addressValidation,
} = require('../utils/validators');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Signup (Normal User only)
router.post(
  '/signup',
  [nameValidation, emailValidation, passwordValidation, addressValidation, validate],
  async (req, res) => {
    try {
      const { name, email, password, address } = req.body;

      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const id = uuidv4();

      await pool.query(
        `INSERT INTO users (id, name, email, password, address, role)
         VALUES (?, ?, ?, ?, ?, 'USER')`,
        [id, name, email, hashedPassword, address]
      );

      const user = { id, name, email, address, role: 'USER' };
      const token = jwt.sign({ userId: id }, process.env.JWT_SECRET, { expiresIn: '7d' });

      res.status(201).json({ user, token });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to create account' });
    }
  }
);

// Login
router.post(
  '/login',
  [emailValidation, body('password').notEmpty().withMessage('Password is required'), validate],
  async (req, res) => {
    try {
      const { email, password } = req.body;

      const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
      if (rows.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const user = rows[0];
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          address: user.address,
          role: user.role,
        },
        token,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

// Update password
router.put(
  '/password',
  authenticate,
  [passwordValidation, validate],
  async (req, res) => {
    try {
      const { password } = req.body;
      const hashedPassword = await bcrypt.hash(password, 12);

      await pool.query('UPDATE users SET password = ? WHERE id = ?', [
        hashedPassword,
        req.user.id,
      ]);

      res.json({ message: 'Password updated successfully' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to update password' });
    }
  }
);

// Get current user
router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;

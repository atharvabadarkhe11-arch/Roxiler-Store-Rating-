const express = require('express');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const {
  validate,
  nameValidation,
  emailValidation,
  passwordValidation,
  addressValidation,
} = require('../utils/validators');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

// Dashboard stats
router.get('/dashboard', async (req, res) => {
  try {
    const [[{ totalUsers }]] = await pool.query('SELECT COUNT(*) AS totalUsers FROM users');
    const [[{ totalStores }]] = await pool.query('SELECT COUNT(*) AS totalStores FROM stores');
    const [[{ totalRatings }]] = await pool.query('SELECT COUNT(*) AS totalRatings FROM ratings');
    res.json({ totalUsers, totalStores, totalRatings });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Create user
router.post(
  '/users',
  [
    nameValidation,
    emailValidation,
    passwordValidation,
    addressValidation,
    body('role').isIn(['ADMIN', 'USER', 'STORE_OWNER']).withMessage('Invalid role'),
    validate,
  ],
  async (req, res) => {
    try {
      const { name, email, password, address, role } = req.body;

      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const id = uuidv4();

      await pool.query(
        `INSERT INTO users (id, name, email, password, address, role)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, name, email, hashedPassword, address, role]
      );

      res.status(201).json({
        user: { id, name, email, address, role },
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to create user' });
    }
  }
);

// Create store + owner
router.post(
  '/stores',
  [
    nameValidation,
    emailValidation,
    addressValidation,
    body('ownerName').isLength({ min: 20, max: 60 }),
    body('ownerEmail').isEmail(),
    body('ownerPassword').isLength({ min: 8, max: 16 }),
    body('ownerAddress').isLength({ max: 400 }),
    validate,
  ],
  async (req, res) => {
    const conn = await pool.getConnection();
    try {
      const {
        name, email, address,
        ownerName, ownerEmail, ownerPassword, ownerAddress,
      } = req.body;

      const [existingStore] = await conn.query('SELECT id FROM stores WHERE email = ?', [email]);
      if (existingStore.length > 0) {
        return res.status(400).json({ error: 'Store email already exists' });
      }

      const [existingUser] = await conn.query('SELECT id FROM users WHERE email = ?', [ownerEmail]);
      if (existingUser.length > 0) {
        return res.status(400).json({ error: 'Owner email already registered' });
      }

      await conn.beginTransaction();

      const ownerId = uuidv4();
      const hashedPassword = await bcrypt.hash(ownerPassword, 12);

      await conn.query(
        `INSERT INTO users (id, name, email, password, address, role)
         VALUES (?, ?, ?, ?, ?, 'STORE_OWNER')`,
        [ownerId, ownerName, ownerEmail, hashedPassword, ownerAddress]
      );

      const storeId = uuidv4();
      await conn.query(
        `INSERT INTO stores (id, name, email, address, ownerId)
         VALUES (?, ?, ?, ?, ?)`,
        [storeId, name, email, address, ownerId]
      );

      await conn.commit();

      res.status(201).json({
        store: {
          id: storeId,
          name,
          email,
          address,
          owner: { id: ownerId, name: ownerName, email: ownerEmail },
        },
      });
    } catch (error) {
      await conn.rollback();
      console.error(error);
      res.status(500).json({ error: 'Failed to create store' });
    } finally {
      conn.release();
    }
  }
);

// List stores
router.get('/stores', async (req, res) => {
  try {
    const { name, email, address, sortBy = 'name', sortOrder = 'asc' } = req.query;

    let sql = `
      SELECT s.id, s.name, s.email, s.address, s.createdAt,
             u.id AS ownerId, u.name AS ownerName, u.email AS ownerEmail,
             ROUND(AVG(r.value), 1) AS rating
      FROM stores s
      LEFT JOIN users u ON s.ownerId = u.id
      LEFT JOIN ratings r ON r.storeId = s.id
      WHERE 1=1
    `;
    const params = [];

    if (name) { sql += ' AND s.name LIKE ?'; params.push(`%${name}%`); }
    if (email) { sql += ' AND s.email LIKE ?'; params.push(`%${email}%`); }
    if (address) { sql += ' AND s.address LIKE ?'; params.push(`%${address}%`); }

    const allowed = ['name', 'email', 'address', 'createdAt'];
    const col = allowed.includes(sortBy) ? sortBy : 'name';
    const order = sortOrder === 'desc' ? 'DESC' : 'ASC';

    sql += ` GROUP BY s.id, u.id ORDER BY s.${col} ${order}`;

    const [rows] = await pool.query(sql, params);

    const stores = rows.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      address: s.address,
      rating: s.rating,
      owner: s.ownerId ? { id: s.ownerId, name: s.ownerName, email: s.ownerEmail } : null,
      createdAt: s.createdAt,
    }));

    res.json({ stores });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch stores' });
  }
});

// List users
router.get('/users', async (req, res) => {
  try {
    const { name, email, address, role, sortBy = 'name', sortOrder = 'asc' } = req.query;

    let sql = `
      SELECT u.id, u.name, u.email, u.address, u.role, u.createdAt,
             ROUND(AVG(r.value), 1) AS rating
      FROM users u
      LEFT JOIN stores s ON s.ownerId = u.id
      LEFT JOIN ratings r ON r.storeId = s.id
      WHERE 1=1
    `;
    const params = [];

    if (name) { sql += ' AND u.name LIKE ?'; params.push(`%${name}%`); }
    if (email) { sql += ' AND u.email LIKE ?'; params.push(`%${email}%`); }
    if (address) { sql += ' AND u.address LIKE ?'; params.push(`%${address}%`); }
    if (role) { sql += ' AND u.role = ?'; params.push(role); }

    const allowed = ['name', 'email', 'address', 'role', 'createdAt'];
    const col = allowed.includes(sortBy) ? sortBy : 'name';
    const order = sortOrder === 'desc' ? 'DESC' : 'ASC';

    sql += ` GROUP BY u.id ORDER BY u.${col} ${order}`;

    const [rows] = await pool.query(sql, params);

    const users = rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      address: u.address,
      role: u.role,
      rating: u.role === 'STORE_OWNER' ? u.rating : null,
      createdAt: u.createdAt,
    }));

    res.json({ users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get single user
router.get('/users/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.address, u.role, u.createdAt,
              s.id AS storeId, s.name AS storeName, s.email AS storeEmail, s.address AS storeAddress,
              ROUND(AVG(r.value), 1) AS rating
       FROM users u
       LEFT JOIN stores s ON s.ownerId = u.id
       LEFT JOIN ratings r ON r.storeId = s.id
       WHERE u.id = ?
       GROUP BY u.id, s.id`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const u = rows[0];
    res.json({
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        address: u.address,
        role: u.role,
        rating: u.role === 'STORE_OWNER' ? u.rating : null,
        store: u.storeId
          ? { id: u.storeId, name: u.storeName, email: u.storeEmail, address: u.storeAddress }
          : null,
        createdAt: u.createdAt,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

module.exports = router;

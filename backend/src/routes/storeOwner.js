const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('STORE_OWNER'));

router.get('/dashboard', async (req, res) => {
  try {
    const [stores] = await pool.query(
      'SELECT id, name, email, address FROM stores WHERE ownerId = ?',
      [req.user.id]
    );

    if (stores.length === 0) {
      return res.status(404).json({ error: 'No store associated with this owner' });
    }

    const store = stores[0];

    const [[{ averageRating, totalRatings }]] = await pool.query(
      `SELECT ROUND(AVG(value), 1) AS averageRating, COUNT(*) AS totalRatings
       FROM ratings WHERE storeId = ?`,
      [store.id]
    );

    const [raters] = await pool.query(
      `SELECT u.id, u.name, u.email, u.address, r.value AS rating, r.createdAt AS ratedAt
       FROM ratings r
       JOIN users u ON u.id = r.userId
       WHERE r.storeId = ?
       ORDER BY r.createdAt DESC`,
      [store.id]
    );

    res.json({
      store,
      averageRating,
      totalRatings,
      raters,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
});

module.exports = router;

const express = require('express');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/:id', authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.id, s.name, s.email, s.address,
              ROUND(AVG(r.value), 1) AS overallRating,
              u.id AS ownerId, u.name AS ownerName, u.email AS ownerEmail
       FROM stores s
       LEFT JOIN ratings r ON r.storeId = s.id
       LEFT JOIN users u ON u.id = s.ownerId
       WHERE s.id = ?
       GROUP BY s.id, u.id`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    const s = rows[0];
    res.json({
      store: {
        id: s.id,
        name: s.name,
        email: s.email,
        address: s.address,
        overallRating: s.overallRating,
        owner: s.ownerId
          ? { id: s.ownerId, name: s.ownerName, email: s.ownerEmail }
          : null,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch store' });
  }
});

module.exports = router;

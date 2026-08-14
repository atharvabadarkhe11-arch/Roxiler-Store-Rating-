const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, ratingValidation } = require('../utils/validators');

const router = express.Router();

router.use(authenticate, authorize('USER'));

// List stores with overall + user rating
router.get('/stores', async (req, res) => {
  try {
    const { name, address, sortBy = 'name', sortOrder = 'asc' } = req.query;

    let sql = `
      SELECT s.id, s.name, s.address, s.createdAt,
             ROUND(AVG(r.value), 1) AS overallRating,
             (
               SELECT value FROM ratings
               WHERE storeId = s.id AND userId = ?
               LIMIT 1
             ) AS userRating
      FROM stores s
      LEFT JOIN ratings r ON r.storeId = s.id
      WHERE 1=1
    `;
    const params = [req.user.id];

    if (name) { sql += ' AND s.name LIKE ?'; params.push(`%${name}%`); }
    if (address) { sql += ' AND s.address LIKE ?'; params.push(`%${address}%`); }

    const allowed = ['name', 'address', 'createdAt'];
    const col = allowed.includes(sortBy) ? sortBy : 'name';
    const order = sortOrder === 'desc' ? 'DESC' : 'ASC';

    sql += ` GROUP BY s.id ORDER BY s.${col} ${order}`;

    const [rows] = await pool.query(sql, params);

    res.json({ stores: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch stores' });
  }
});

// Submit or update rating (upsert)
router.post(
  '/ratings',
  [ratingValidation, validate],
  async (req, res) => {
    try {
      const { storeId, value } = req.body;

      if (!storeId) {
        return res.status(400).json({ error: 'storeId is required' });
      }

      const [stores] = await pool.query('SELECT id FROM stores WHERE id = ?', [storeId]);
      if (stores.length === 0) {
        return res.status(404).json({ error: 'Store not found' });
      }

      const [existing] = await pool.query(
        'SELECT id FROM ratings WHERE userId = ? AND storeId = ?',
        [req.user.id, storeId]
      );

      if (existing.length > 0) {
        await pool.query('UPDATE ratings SET value = ? WHERE id = ?', [
          value,
          existing[0].id,
        ]);
        return res.json({
          rating: { id: existing[0].id, value, userId: req.user.id, storeId },
          message: 'Rating updated successfully',
        });
      }

      const id = uuidv4();
      await pool.query(
        'INSERT INTO ratings (id, value, userId, storeId) VALUES (?, ?, ?, ?)',
        [id, value, req.user.id, storeId]
      );

      res.json({
        rating: { id, value, userId: req.user.id, storeId },
        message: 'Rating submitted successfully',
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to submit rating' });
    }
  }
);

// Explicit update
router.put(
  '/ratings/:storeId',
  [ratingValidation, validate],
  async (req, res) => {
    try {
      const { value } = req.body;
      const { storeId } = req.params;

      const [existing] = await pool.query(
        'SELECT id FROM ratings WHERE userId = ? AND storeId = ?',
        [req.user.id, storeId]
      );

      if (existing.length === 0) {
        return res.status(404).json({ error: 'No existing rating found. Use POST to submit.' });
      }

      await pool.query('UPDATE ratings SET value = ? WHERE id = ?', [
        value,
        existing[0].id,
      ]);

      res.json({
        rating: { id: existing[0].id, value, userId: req.user.id, storeId },
        message: 'Rating updated successfully',
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to update rating' });
    }
  }
);

module.exports = router;

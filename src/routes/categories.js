const router = require('express').Router();
const pool = require('../db');
const { requireRole } = require('../middleware');

router.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM categories ORDER BY name');
  res.json({ data: rows });
});

router.post('/', requireRole('admin', 'manager'), async (req, res) => {
  if (!req.body.name) return res.status(400).json({ error: 'name is required' });
  const { rows } = await pool.query('INSERT INTO categories (name) VALUES ($1) RETURNING *', [req.body.name]);
  res.status(201).json(rows[0]);
});

module.exports = router;

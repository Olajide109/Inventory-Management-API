const router = require('express').Router();
const pool = require('../db');
const { requireRole } = require('../middleware');

const canManage = requireRole('admin', 'manager');

router.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM suppliers ORDER BY name');
  res.json({ data: rows });
});

router.post('/', canManage, async (req, res) => {
  const { name, email, phone } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const { rows } = await pool.query(
    'INSERT INTO suppliers (name, email, phone) VALUES ($1, $2, $3) RETURNING *',
    [name, email || null, phone || null]
  );
  res.status(201).json(rows[0]);
});

router.put('/:id', canManage, async (req, res) => {
  const { name, email, phone } = req.body;
  const { rows } = await pool.query(
    `UPDATE suppliers SET name = COALESCE($1, name), email = COALESCE($2, email), phone = COALESCE($3, phone)
     WHERE id = $4 RETURNING *`,
    [name, email, phone, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Supplier not found' });
  res.json(rows[0]);
});

router.delete('/:id', canManage, async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM suppliers WHERE id = $1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Supplier not found' });
  res.status(204).end();
});

module.exports = router;

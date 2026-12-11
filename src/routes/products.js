const router = require('express').Router();
const pool = require('../db');
const { requireRole } = require('../middleware');

const canManage = requireRole('admin', 'manager');

// List with search (?q=), filter (?category_id=) and pagination (?page=&limit=)
router.get('/', async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
  const where = [];
  const params = [];

  if (req.query.q) {
    params.push(`%${req.query.q}%`);
    where.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`);
  }
  if (req.query.category_id) {
    params.push(req.query.category_id);
    where.push(`p.category_id = $${params.length}`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = await pool.query(`SELECT count(*) FROM products p ${clause}`, params);
  params.push(limit, (page - 1) * limit);
  const { rows } = await pool.query(
    `SELECT p.*, c.name AS category_name, s.name AS supplier_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       ${clause}
       ORDER BY p.name
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json({ data: rows, page, limit, total: Number(total.rows[0].count) });
});

router.get('/:id', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Product not found' });
  res.json(rows[0]);
});

// New products start at quantity 0. Stock only changes through /stock/movements.
router.post('/', canManage, async (req, res) => {
  const { name, sku, description, unit_price, category_id, supplier_id, reorder_level } = req.body;
  if (!name || !sku || unit_price == null || isNaN(Number(unit_price)) || Number(unit_price) < 0) {
    return res.status(400).json({ error: 'name, sku and a valid unit_price are required' });
  }
  const { rows } = await pool.query(
    `INSERT INTO products (name, sku, description, unit_price, category_id, supplier_id, reorder_level)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 5)) RETURNING *`,
    [name, sku, description || null, unit_price, category_id || null, supplier_id || null, reorder_level]
  );
  res.status(201).json(rows[0]);
});

router.put('/:id', canManage, async (req, res) => {
  const { name, sku, description, unit_price, category_id, supplier_id, reorder_level } = req.body;
  const { rows } = await pool.query(
    `UPDATE products SET
       name = COALESCE($1, name), sku = COALESCE($2, sku), description = COALESCE($3, description),
       unit_price = COALESCE($4, unit_price), category_id = COALESCE($5, category_id),
       supplier_id = COALESCE($6, supplier_id), reorder_level = COALESCE($7, reorder_level),
       updated_at = now()
     WHERE id = $8 RETURNING *`,
    [name, sku, description, unit_price, category_id, supplier_id, reorder_level, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Product not found' });
  res.json(rows[0]);
});

// Products that have stock history cannot be deleted (it would break the audit trail).
router.delete('/:id', requireRole('admin'), async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Product not found' });
  res.status(204).end();
});

module.exports = router;

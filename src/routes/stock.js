const router = require('express').Router();
const pool = require('../db');

const TYPES = ['in', 'out', 'adjustment'];

// Record stock in, out, or an adjustment (a signed correction after a stock count).
router.post('/movements', async (req, res) => {
  const { product_id, type, quantity, reason } = req.body;
  const qty = Number(quantity);

  if (!Number.isInteger(Number(product_id))) return res.status(400).json({ error: 'product_id is required' });
  if (!TYPES.includes(type)) return res.status(400).json({ error: `type must be one of: ${TYPES.join(', ')}` });
  if (!Number.isInteger(qty) || qty === 0) return res.status(400).json({ error: 'quantity must be a non-zero whole number' });
  if (type !== 'adjustment' && qty < 0) return res.status(400).json({ error: 'quantity must be positive for in/out' });
  if (type === 'adjustment' && !reason) return res.status(400).json({ error: 'A reason is required for adjustments' });

  const change = type === 'out' ? -qty : qty;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // FOR UPDATE locks the row so two people cannot update the same stock at once.
    const product = await client.query('SELECT quantity FROM products WHERE id = $1 FOR UPDATE', [product_id]);
    if (!product.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Product not found' });
    }
    const newQty = product.rows[0].quantity + change;
    if (newQty < 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: `Not enough stock. Only ${product.rows[0].quantity} available` });
    }
    await client.query('UPDATE products SET quantity = $1, updated_at = now() WHERE id = $2', [newQty, product_id]);
    const { rows } = await client.query(
      `INSERT INTO stock_movements (product_id, type, quantity_change, quantity_after, reason, performed_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [product_id, type, change, newQty, reason || null, req.user.id]
    );
    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// Movement history, optionally for one product (?product_id=)
router.get('/movements', async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
  const params = [];
  let clause = '';
  if (req.query.product_id) {
    params.push(req.query.product_id);
    clause = 'WHERE m.product_id = $1';
  }
  params.push(limit, (page - 1) * limit);
  const { rows } = await pool.query(
    `SELECT m.*, p.name AS product_name, u.name AS performed_by_name
       FROM stock_movements m
       JOIN products p ON p.id = m.product_id
       JOIN users u ON u.id = m.performed_by
       ${clause}
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json({ data: rows, page, limit });
});

// Products at or below their reorder level
router.get('/low', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, name, sku, quantity, reorder_level FROM products WHERE quantity <= reorder_level ORDER BY quantity'
  );
  res.json({ data: rows });
});

module.exports = router;

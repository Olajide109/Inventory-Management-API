const router = require('express').Router();
const pool = require('../db');
const { requireRole } = require('../middleware');

router.get('/summary', requireRole('admin', 'manager'), async (req, res) => {
  const totals = await pool.query(
    `SELECT count(*)::int AS total_products,
            COALESCE(sum(quantity * unit_price), 0) AS stock_value,
            count(*) FILTER (WHERE quantity <= reorder_level)::int AS low_stock_count
       FROM products`
  );
  const top = await pool.query(
    `SELECT p.id, p.name, p.sku, sum(abs(m.quantity_change))::int AS units_moved
       FROM stock_movements m JOIN products p ON p.id = m.product_id
      WHERE m.created_at >= now() - interval '30 days'
      GROUP BY p.id ORDER BY units_moved DESC LIMIT 5`
  );
  res.json({ ...totals.rows[0], most_active_last_30_days: top.rows });
});

module.exports = router;

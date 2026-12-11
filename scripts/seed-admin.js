require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/db');

(async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Admin', $1, $2, 'admin') ON CONFLICT (email) DO NOTHING`,
    [email.toLowerCase(), hash]
  );
  console.log(`Admin user ready: ${email}`);
  await pool.end();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

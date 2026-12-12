require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { authenticate, errorHandler } = require('./middleware');

if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
  console.error('Missing JWT_SECRET or DATABASE_URL. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/auth', require('./routes/auth'));
app.use('/categories', authenticate, require('./routes/categories'));
app.use('/suppliers', authenticate, require('./routes/suppliers'));
app.use('/products', authenticate, require('./routes/products'));
app.use('/stock', authenticate, require('./routes/stock'));
app.use('/reports', authenticate, require('./routes/reports'));

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Inventory API running on http://localhost:${port}`));
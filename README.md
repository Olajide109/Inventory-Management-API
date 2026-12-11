# Inventory Management API

A REST API for tracking products, suppliers and stock levels. Built with Node.js, Express and PostgreSQL.

## Run it

```bash
cp .env.example .env        # then set JWT_SECRET to a long random string
docker compose up -d        # starts PostgreSQL (or use your own and edit DATABASE_URL)
npm install
npm run db:init             # creates the tables (this wipes existing data)
npm run db:seed             # creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev
```

The API runs on http://localhost:3000. Check it with `GET /health`.

## Roles

| Role | Can do |
|---|---|
| staff | View everything, record stock movements |
| manager | Everything staff can, plus manage products, categories, suppliers, and view reports |
| admin | Everything, plus delete products and create users |

## Endpoints

Everything except `/health` and `/auth/login` needs the header `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/login | Log in, get a token |
| POST | /auth/register | Create a user (admin) |
| GET / POST | /categories | List / create categories |
| GET / POST | /suppliers | List / create suppliers |
| PUT / DELETE | /suppliers/:id | Update / delete a supplier |
| GET | /products?q=&category_id=&page=&limit= | Search and list products |
| GET | /products/:id | One product |
| POST | /products | Create a product (starts at quantity 0) |
| PUT / DELETE | /products/:id | Update / delete a product |
| POST | /stock/movements | Record `in`, `out` or `adjustment` |
| GET | /stock/movements?product_id= | Movement history (the audit log) |
| GET | /stock/low | Products at or below reorder level |
| GET | /reports/summary | Stock value, low-stock count, most active items |

### Example

```bash
# log in
curl -X POST localhost:3000/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"ChangeMe123!"}'

# add stock
curl -X POST localhost:3000/stock/movements -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"product_id":1,"type":"in","quantity":50,"reason":"Delivery from supplier"}'
```

## How stock stays accurate

Quantity only changes through `/stock/movements`. Each movement runs in a database transaction that locks the product row, refuses to take stock below zero, and writes an audit record (who, when, why, quantity before and after).

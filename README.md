# Inventory Management API

A REST API for tracking products, suppliers and stock levels. Built with Node.js, Express and PostgreSQL.

**Features:** product, category and supplier management; stock in / out / adjustments; a full audit log of every stock change; login with role-based access (admin, manager, staff); low-stock alerts; summary reports.

## Quick start

You need **Node.js 18+** and a **PostgreSQL** database. Pick Option A or B for the database, then follow the common steps.

### Option A: Docker (easiest, no editing needed)

```bash
cp .env.example .env          # Windows: copy .env.example .env
docker compose up -d          # starts PostgreSQL with the right settings
```

### Option B: Your own PostgreSQL

1. Create an empty database named `inventory`.
2. Copy `.env.example` to `.env` (Windows: `copy .env.example .env`).
3. In `.env`, set `DATABASE_URL` to match your setup:

```
DATABASE_URL=postgres://YOUR_USER:YOUR_PASSWORD@localhost:5432/inventory
```

### Then, for both options

```bash
npm install
npm run db:init       # creates the tables (wipes any existing data)
npm run db:seed       # creates the first admin user
npm run db:sample     # optional: adds demo products and stock history
npm run dev           # starts the API
```

The API runs at **http://localhost:3000**. Check it at `/health`.

> `.env` is git-ignored, so real passwords never get committed. `.env.example` only holds placeholder values. For anything beyond local testing, change `JWT_SECRET` and the admin password.

## Log in and try it

Default admin account (from `.env.example`, for local testing only):

- **Email:** `admin@example.com`
- **Password:** `ChangeMe123!`

**Easiest way:** import `Inventory-API.postman_collection.json` into Postman. Run **1. Login** first. It saves the token automatically, then every other request works.

**With curl:**

```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"ChangeMe123!"}'

curl http://localhost:3000/products -H "Authorization: Bearer YOUR_TOKEN"
```

If you ran `npm run db:sample`, try `/products`, `/stock/low` and `/reports/summary` straight away.

### Logging in with Postman by hand

If you are not using the collection, do this once:

1. Create a new request, set the method to **POST** and the URL to `http://localhost:3000/auth/login`.
2. Open **Body**, choose **raw**, set the type to **JSON**, and paste:
   ```json
   { "email": "admin@example.com", "password": "ChangeMe123!" }
   ```
3. Click **Send**. The response contains a `token`. Copy the long token value (without the quotes).
4. For every other request, open the **Authorization** tab, choose **Bearer Token**, and paste the token.

Tokens last 8 hours. If you get `Invalid or expired token`, log in again. If you get `Missing token`, the Authorization tab is empty.

## Roles

| Role | Can do |
|---|---|
| staff | View everything, record stock movements |
| manager | Everything staff can, plus manage products, categories and suppliers, and view reports |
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

Example stock movement:

```json
{ "product_id": 1, "type": "in", "quantity": 50, "reason": "Delivery from supplier" }
```

For `adjustment`, `quantity` is a signed correction (for example `-2`) and a `reason` is required.

## Database tables

`users`, `categories`, `suppliers`, `products` and `stock_movements`. The full definition is in `schema.sql`.

## How stock stays accurate

Quantity only changes through `/stock/movements`. Each movement runs in a database transaction that locks the product row, refuses to take stock below zero, and writes an audit record (who, when, why, quantity before and after). Products with stock history cannot be deleted, so the audit trail stays intact.

## Troubleshooting

- **"Missing JWT_SECRET or DATABASE_URL":** `.env` is missing or misnamed.
- **Cannot connect / ECONNREFUSED:** PostgreSQL isn't running, or `DATABASE_URL` is wrong.
- **"password authentication failed":** the password in `DATABASE_URL` doesn't match your PostgreSQL password.
- **"Invalid or expired token":** log in again (tokens last 8 hours).

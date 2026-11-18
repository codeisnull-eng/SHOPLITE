# ShopLite API

Node.js and Express REST API for the ShopLite store management project. The React app can use this API as its data source.

## What it supports

- Product catalog, stock levels, low-stock filtering, product updates, and archiving.
- Till checkout that checks stock, calculates totals, and reduces inventory.
- Returns linked to a sale. `restock` returns the item to available stock; `writeOff` records the return without increasing stock.
- Purchase orders with draft, ordered, received, and cancelled states. Receiving an order adds its quantities to stock.
- Cash-up records with expected cash and variance calculations.
- Dashboard summary for today's sales and returns, low stock, pending orders, and recent sales.

## Requirements

- Node.js 20 or newer.
- MongoDB running locally, or a MongoDB Atlas connection string.

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` in `.env` to your local MongoDB or Atlas connection string.
4. Start the API with `npm run dev`.
5. Check `http://localhost:4000/api/v1/health`.

The API listens on port `4000` by default. Set `CLIENT_ORIGIN` to the React development URL; multiple origins can be separated with commas.

## API conventions

- Base URL: `http://localhost:4000/api/v1`
- JSON request and response bodies.
- Successful responses use `{ "success": true, "data": ... }`.
- Errors use `{ "success": false, "message": "..." }`.
- Product ids and sale ids are MongoDB ObjectId strings.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check that the API is running |
| GET, POST | `/products` | List or create products |
| GET, PATCH, DELETE | `/products/:id` | Read, update, or archive a product |
| GET, POST | `/sales` | List sales or complete a till sale |
| GET | `/sales/:id` | Read a sale and its receipt details |
| GET, POST | `/returns` | List returns or record a return |
| GET, POST | `/orders` | List or create purchase orders |
| PATCH | `/orders/:id/status` | Mark a draft order ordered or cancelled |
| POST | `/orders/:id/receive` | Receive an ordered purchase order into stock |
| GET, POST | `/cash-ups` | List cash-ups or close a business day |
| GET | `/dashboard` | Get the dashboard summary |

### Create a product

`POST /products`

```json
{
  "name": "Arabica Coffee 250g",
  "sku": "COF-250",
  "category": "Drinks",
  "price": 4.5,
  "cost": 2.2,
  "stock": 20,
  "reorderLevel": 5
}
```

### Complete a sale

`POST /sales`

```json
{
  "items": [
    { "productId": "PRODUCT_OBJECT_ID", "quantity": 2 }
  ],
  "discount": 0,
  "paymentMethod": "cash"
}
```

The API reads each product's current price, rejects a sale if stock is insufficient, then reduces inventory. `paymentMethod` can be `cash`, `card`, or `other`.

### Record a return

`POST /returns`

```json
{
  "saleId": "SALE_OBJECT_ID",
  "reason": "Item damaged",
  "items": [
    { "productId": "PRODUCT_OBJECT_ID", "quantity": 1, "disposition": "writeOff" }
  ]
}
```

`disposition` must be `restock` or `writeOff`. Returns cannot exceed the quantity sold less quantities already returned.

### Create and receive a purchase order

`POST /orders`

```json
{
  "supplier": "North Market Supply",
  "items": [
    { "productId": "PRODUCT_OBJECT_ID", "quantity": 10, "unitCost": 2.1 }
  ],
  "notes": "Weekly restock"
}
```

New orders start as `draft`. Use `PATCH /orders/:id/status` with `{ "status": "ordered" }`, then call `POST /orders/:id/receive` when the delivery arrives.

### Close the cash-up

`POST /cash-ups`

```json
{
  "businessDate": "2026-11-19",
  "openingFloat": 50,
  "cashIn": 0,
  "cashOut": 0,
  "countedCash": 245,
  "note": "End of shift"
}
```

The API totals cash sales for the selected UTC date. It calculates `expectedCash = openingFloat + cashSales + cashIn - cashOut` and stores the difference between counted and expected cash as `variance`. A date can only be closed once.

## Frontend integration

The React app should call the API from its components or API client module. For example, `GET /api/v1/products` returns `{ success, count, data }`. Set `CLIENT_ORIGIN` to the React app's development URL before starting the API.

## Current scope

This is the first backend version for the core ShopLite workflows. It does not include user accounts, permissions, supplier management, or multi-branch stock. Those can be added when the team's requirements are agreed. Stock-changing workflows are designed for a single-store class project; production use should add database transactions and authentication.

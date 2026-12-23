# ShopLite API

Node.js and Express REST API for the ShopLite store management project. The React app can use this API as its data source.

## What it supports

- Product catalog with SKU/barcode and tax rate, product updates, and archiving.
- Multiple shops, per-shop stock balances, low-stock filtering, adjustments, movement history, and reconciliation.
- Till checkout that checks stock, calculates totals, and reduces inventory.
- Returns linked to a sale. `restock` returns the item to available stock; `writeOff` records the return without increasing stock.
- Purchase orders with draft, ordered, received, cancelled, and expired states. Draft orders expire after three days unless marked ordered (supplier confirmation); receiving adds quantities to that shop's stock.
- Supplier contact records that can be added, edited, archived, and linked to new purchase orders.
- Cash-up records with expected cash and variance calculations.
- Dashboard summary for today's sales and returns, low stock, pending orders, and recent sales.

## Requirements

- Node.js 20 or newer.
- MongoDB running locally, or a MongoDB Atlas connection string.

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` in `.env` to your local MongoDB or Atlas connection string and set `MONGODB_DB_NAME=shoplite` (the code defaults to `shoplite`). Keep the database username and password in the URI; never commit `.env`.
4. Start the API with `npm run dev`.
5. Check `http://localhost:4000/api/v1/health`.

Run the lightweight checks with `npm test`. They check the interface's core pages and the JSON 404 response; they do not replace API/database workflow tests.

The API listens on port `4000` by default. Set `CLIENT_ORIGIN` to the React development URL; multiple origins can be separated with commas.

## Deploy the API to Render

The root `render.yaml` defines the Node web service, start/build commands, health check, and environment-variable names. In Render, create a new Blueprint from this GitHub repository and provide `MONGODB_URI` in the setup form. The URI must point to the Atlas user with access to the `shoplite` database. Do not put credentials in this file or in GitHub. Render free web services may sleep after inactivity and take time to wake up.

The service serves the ShopLite browser interface at `/` and the API under `/api/v1`. The interface covers dashboard, products, point of sale, returns, inventory adjustments, and purchase orders. User login and role permissions are not implemented yet. Finish and review authentication before using this public API with real or shared data. Atlas network access also needs to be configured for Render before the service can connect.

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
| GET, POST | `/suppliers` | List or create suppliers |
| PATCH, DELETE | `/suppliers/:id` | Edit or archive a supplier |
| PATCH | `/orders/:id/status` | Mark a draft order ordered or cancelled |
| POST | `/orders/:id/receive` | Receive an ordered purchase order into stock |
| GET, POST | `/cash-ups` | List cash-ups or close a business day |
| GET | `/dashboard` | Get the dashboard summary |
| GET, POST | `/shops` | List or create shops |
| GET | `/stocks` | List balances for a shop |
| GET | `/stocks/summary` | Get per-product stock and low-stock flags |
| GET | `/stocks/movements` | View stock movement history |
| POST | `/stocks/adjustments` | Set counted quantity with a required reason |
| GET | `/stocks/reconciliation` | Compare balances with movement totals |

Stock, dashboard, cash-up, and purchase-order list endpoints accept `?shopId=SHOP_OBJECT_ID`. Write requests that change stock accept `shopId` in the JSON body where applicable. If no shop is supplied, the API creates or uses the default `Main Shop`.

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

Products can also include `barcode` and `taxRate`. Direct stock edits through `PATCH /products/:id` are rejected; use the adjustment endpoint so the reason and movement are recorded.

### Shops and stock

`POST /shops` creates an additional shop:

```json
{ "name": "Downtown", "code": "downtown", "address": "Amman" }
```

`POST /stocks/adjustments` sets the counted quantity and records the difference as a movement:

```json
{ "shopId": "SHOP_OBJECT_ID", "productId": "PRODUCT_OBJECT_ID", "countedQuantity": 18, "reason": "Physical count" }
```

Sales, restocked returns, and purchase-order receiving write stock movements within database transactions. `GET /stocks/reconciliation?shopId=...` compares each balance against its movement ledger.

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

New orders start as `draft` and expire after three days unless supplier confirmation is recorded by setting the status to `ordered`. Use `PATCH /orders/:id/status` with `{ "status": "ordered" }`, then call `POST /orders/:id/receive` when the delivery arrives. Expired drafts are marked `expired` when that shop's order list is requested.

To link a registered supplier, send `supplierId` in place of the `supplier` name when creating an order. The order retains the supplier name at creation time.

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

The API totals cash sales for the selected UTC date and shop. It calculates `expectedCash = openingFloat + cashSales + cashIn - cashOut` and stores the difference between counted and expected cash as `variance`. A date can only be closed once per shop.

## Frontend integration

The React app should call the API from its components or API client module. For example, `GET /api/v1/products` returns `{ success, count, data }`. Set `CLIENT_ORIGIN` to the React app's development URL before starting the API.

## Current scope

This backend version covers catalog, POS, returns, purchase orders, per-shop inventory, cash-up, and dashboard workflows. User accounts and role permissions, standalone supplier records, and production deployment hardening are not included yet. Protect the API before exposing it publicly. For older databases, the first time a product balance is needed at the default shop, its legacy `Product.stock` value is imported as an opening movement; back up data before adopting the new schema.

If the database already ran the older single-shop version, remove its old unique index on `businessDate` in the `cashups` collection (`db.cashups.dropIndex("businessDate_1")`) so the new per-shop unique index can allow the same date at different shops.

## Demand forecasting

Open **Demand forecasting** in the navigation. Choose simulated sales for the
presentation or recorded sales for a forecast based on the store's history,
then select **Generate forecast**. Runs are saved in MongoDB. Simulated sales
are generated separately and do not modify sales, stock or purchase orders.

The model is ridge regression trained per branch and product using daily net
units, the previous day, the same weekday last week, a seven-day average and
weekday features. It uses up to 90 completed days, excluding today. With at
least 28 days and eight selling days, the last seven days are held out for
evaluation. If the model's mean absolute error is worse than the seven-day
average, the average is used for the forecast. Sparse histories also use the
average. Forecasts start tomorrow and cover seven days.

Suggested quantities include forecast units and the product's reorder level,
less current stock and outstanding confirmed deliveries. Suggestions for
recorded sales can be added to the purchase-order draft workspace for review.
No orders are submitted automatically. Recommendations are withheld when
recorded history is too short. Accuracy depends on the quality and amount of
recorded sales; simulated results are for demonstration only.

## Sale tax calculation

Product selling prices are treated as **before tax**. The optional product tax
rate defaults to 0%. At checkout, discounts are allocated across line items
before tax is calculated and rounded to cents. Receipts show the tax total.
Returns use the amounts saved on the original sale and cumulative rounding
for partial returns. Older receipts retain their original amounts.

This is the demonstration's chosen calculation convention. Confirm the
required pricing and tax rules before using it for real transactions.

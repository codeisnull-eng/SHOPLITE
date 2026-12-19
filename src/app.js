import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cashUpRoutes from './routes/cashUpRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import operationsRoutes from './routes/operationsRoutes.js';
import productRoutes from './routes/productRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import returnRoutes from './routes/returnRoutes.js';
import saleRoutes from './routes/saleRoutes.js';
import stockRoutes from './routes/stockRoutes.js';
import supplierRoutes from './routes/supplierRoutes.js';
import errorHandler from './middleware/errorHandler.js';
import notFound from './middleware/notFound.js';

const app = express();
const publicDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(',').map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));
app.get('/api/v1/health', (req, res) => res.json({ success: true, message: 'ShopLite API is running.' }));
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/sales', saleRoutes);
app.use('/api/v1/returns', returnRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/operations', operationsRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
app.use('/api/v1/cash-ups', cashUpRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1', stockRoutes);
app.use(express.static(publicDirectory));
app.use(notFound);
app.use(errorHandler);

export default app;

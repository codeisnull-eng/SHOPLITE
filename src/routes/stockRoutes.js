import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { createAdjustment, createShop, getStockSummary, listMovements, listShops, listStock, reconcileStock } from '../controllers/stockController.js';

const router = Router();
router.get('/shops', asyncHandler(listShops));
router.post('/shops', asyncHandler(createShop));
router.get('/stocks/summary', asyncHandler(getStockSummary));
router.get('/stocks/movements', asyncHandler(listMovements));
router.post('/stocks/adjustments', asyncHandler(createAdjustment));
router.get('/stocks/reconciliation', asyncHandler(reconcileStock));
router.get('/stocks', asyncHandler(listStock));
export default router;

import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { createSale, getSale, listSales } from '../controllers/saleController.js';

const router = Router();
router.route('/').get(asyncHandler(listSales)).post(asyncHandler(createSale));
router.get('/:id', asyncHandler(getSale));
export default router;

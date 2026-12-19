import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { salesReport, exportSalesReport } from '../controllers/reportController.js';
const router = Router();
router.get('/sales', asyncHandler(salesReport));
router.get('/sales.xlsx', asyncHandler(exportSalesReport));
export default router;

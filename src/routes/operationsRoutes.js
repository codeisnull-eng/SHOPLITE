import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { createTransfer, listTransfers, getInsights } from '../controllers/operationsController.js';

const router = Router();
router.get('/transfers', asyncHandler(listTransfers));
router.post('/transfers', asyncHandler(createTransfer));
router.get('/insights', asyncHandler(getInsights));
export default router;

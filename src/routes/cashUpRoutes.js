import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { closeCashUp, listCashUps } from '../controllers/cashUpController.js';

const router = Router();
router.route('/').get(asyncHandler(listCashUps)).post(asyncHandler(closeCashUp));
export default router;

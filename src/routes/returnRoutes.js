import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { createReturn, listReturns } from '../controllers/returnController.js';

const router = Router();
router.route('/').get(asyncHandler(listReturns)).post(asyncHandler(createReturn));
export default router;

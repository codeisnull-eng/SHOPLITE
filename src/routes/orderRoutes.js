import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { createOrder, listOrders, receiveOrder, updateOrderStatus } from '../controllers/orderController.js';

const router = Router();
router.route('/').get(asyncHandler(listOrders)).post(asyncHandler(createOrder));
router.patch('/:id/status', asyncHandler(updateOrderStatus));
router.post('/:id/receive', asyncHandler(receiveOrder));
export default router;

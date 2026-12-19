import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { createOrder, getOrder, listOrders, orderSuggestions, receiveOrder, updateOrderStatus } from '../controllers/orderController.js';

const router = Router();
router.get('/suggestions', asyncHandler(orderSuggestions));
router.route('/').get(asyncHandler(listOrders)).post(asyncHandler(createOrder));
router.get('/:id', asyncHandler(getOrder));
router.patch('/:id/status', asyncHandler(updateOrderStatus));
router.post('/:id/receive', asyncHandler(receiveOrder));
export default router;

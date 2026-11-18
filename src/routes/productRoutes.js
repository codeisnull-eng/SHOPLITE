import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { createProduct, deactivateProduct, getProduct, listProducts, updateProduct } from '../controllers/productController.js';

const router = Router();
router.route('/').get(asyncHandler(listProducts)).post(asyncHandler(createProduct));
router.route('/:id').get(asyncHandler(getProduct)).patch(asyncHandler(updateProduct)).delete(asyncHandler(deactivateProduct));
export default router;

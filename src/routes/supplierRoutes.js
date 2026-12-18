import { Router } from 'express';
import { archiveSupplier, createSupplier, listSuppliers, updateSupplier } from '../controllers/supplierController.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = Router();
router.route('/').get(asyncHandler(listSuppliers)).post(asyncHandler(createSupplier));
router.route('/:id').patch(asyncHandler(updateSupplier)).delete(asyncHandler(archiveSupplier));
export default router;

import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { latestForecast, generateForecast } from '../controllers/forecastController.js';
const router = Router();
router.get('/latest',asyncHandler(latestForecast));
router.post('/',asyncHandler(generateForecast));
export default router;

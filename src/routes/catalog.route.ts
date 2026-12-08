// src/routes/catalog.route.ts
import { Router } from 'express';
import { getCategories, getProducts, getProductDetail } from '../controllers/catalog.controller';

const router = Router();

router.get('/categories', getCategories);
router.get('/products', getProducts);
router.get('/products/:id', getProductDetail);

export default router;
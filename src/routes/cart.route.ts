// src/routes/cart.route.ts
import { Router } from 'express';
import { getCart, addToCart, updateItemQty, removeItem, clearCart } from '../controllers/cart.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getCart);
router.post('/items', addToCart);
router.patch('/items/:id', updateItemQty);
router.delete('/items/:id', removeItem);
router.delete('/', clearCart);

export default router;
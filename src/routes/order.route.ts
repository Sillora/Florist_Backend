// src/routes/order.route.ts
import { Router } from 'express';
import {
  createOrder, getMyOrders, getOrderDetail, cancelOrder,
  updateOrderStatus, assignCourier, rateOrder,
} from '../controllers/order.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorize.middleware';

const router = Router();

router.use(authenticate);

router.post('/', createOrder);                                  // CLIENT/OWNER checkout
router.get('/', getMyOrders);                                   // List sesuai role
router.get('/:id', getOrderDetail);                             // Detail + timeline
router.patch('/:id/cancel', cancelOrder);                       // CLIENT/OWNER
router.patch('/:id/status', authorize('OWNER', 'KURIR'), updateOrderStatus);
router.patch('/:id/assign', authorize('OWNER'), assignCourier);
router.post('/:id/rating', authorize('CLIENT'), rateOrder);

export default router;
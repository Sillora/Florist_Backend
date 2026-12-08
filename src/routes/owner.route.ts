// src/routes/owner.route.ts
import { Router } from 'express';
import { 
  getDashboard, getRevenueChart, getRecentOrders 
} from '../controllers/owner-dashboard.controller';
import { 
  getProducts, getProductDetail, createProduct, 
  updateProduct, deleteProduct, getLowStock 
} from '../controllers/owner-product.controller';
import { 
  getOrders, getOrderDetail, updateStatus as updateOrderStatus, 
  updatePayment, assignCourier 
} from '../controllers/owner-order.controller';
import { 
  getUsers, updateRole, updateStatus as updateUserStatus, getStats 
} from '../controllers/owner-user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorize.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';

const router = Router();

// SEMUA endpoint owner wajib login + role OWNER
router.use(authenticate, authorize('OWNER'));

// === DASHBOARD ===
router.get('/dashboard', getDashboard);
router.get('/dashboard/revenue', getRevenueChart);
router.get('/dashboard/recent-orders', getRecentOrders);

// === PRODUCTS ===
router.get('/products', getProducts);
router.get('/products/low-stock', getLowStock);
router.get('/products/:id', getProductDetail);
router.post('/products', uploadSingleImage, createProduct);
router.patch('/products/:id', uploadSingleImage, updateProduct);
router.delete('/products/:id', deleteProduct);

// === ORDERS ===
router.get('/orders', getOrders);
router.get('/orders/:id', getOrderDetail);
router.patch('/orders/:id/status', updateOrderStatus); // Alias: updateOrderStatus
router.patch('/orders/:id/payment', updatePayment);
router.patch('/orders/:id/assign-courier', assignCourier);

// === USER MANAGEMENT ===
router.get('/users', getUsers);
router.get('/users/stats', getStats);
router.patch('/users/:id/role', updateRole);
router.patch('/users/:id/status', updateUserStatus); // Alias: updateUserStatus

export default router;
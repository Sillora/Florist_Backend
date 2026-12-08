// src/index.ts
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.route';
import postRoutes from './routes/post.route';
import catalogRoutes from './routes/catalog.route';
import ownerRoutes from './routes/owner.route';
import cartRoutes from './routes/cart.route';
import orderRoutes from './routes/order.route';
import walletRoutes from './routes/wallet.route';
import courierRoutes from './routes/courier.route';
import userRoutes from './routes/user.route';
import { errorHandler } from './middleware/error.middleware';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: '*', 
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], 
  allowedHeaders: ['Content-Type', 'Authorization'], 
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => res.json({ 
  message: 'BLOOMMANAGE REST API is running!',
  version: '2.1',
  endpoints: {
    auth: '/api/v1/auth',
    catalog: '/api/v1/catalog',
    owner: '/api/v1/owner',
    cart: '/api/v1/cart',
    orders: '/api/v1/orders',
    wallet: '/api/v1/wallet',
    courier: '/api/v1/courier',
    users: '/api/v1/users',
  }
}));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/posts', postRoutes);
app.use('/api/v1/catalog', catalogRoutes);
app.use('/api/v1/owner', ownerRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/wallet', walletRoutes);
app.use('/api/v1/courier', courierRoutes);
app.use('/api/v1/users', userRoutes);

app.use(errorHandler);

// ==========================================
// PERBAIKAN UNTUK VERCEL:
// Hanya jalankan listen jika BUKAN di production (lokal)
// ==========================================
// if (process.env.NODE_ENV !== 'production') {
//   app.listen(PORT, () => {
//     console.log(`🚀 BLOOMMANAGE API running on http://localhost:${PORT}`);
//   });
// }

// WAJIB: Ekspor app agar Vercel bisa membacanya sebagai Serverless Function
export default app;
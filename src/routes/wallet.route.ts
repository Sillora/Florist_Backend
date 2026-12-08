// src/routes/wallet.route.ts
import { Router } from 'express';
import { getWallet, topup, withdraw } from '../controllers/wallet.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getWallet);
router.post('/topup', topup);
router.post('/withdraw', withdraw);

export default router;
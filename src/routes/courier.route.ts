// src/routes/courier.route.ts
import { Router } from 'express';
import { 
  toggleShift, updateProfile, acceptOffer, 
  verifyCode, submitPod, reportIssue, getStats 
} from '../controllers/courier.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorize.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';

const router = Router();

// Semua endpoint kurir wajib login DAN role KURIR
router.use(authenticate, authorize('KURIR'));

router.patch('/status', toggleShift);
router.patch('/profile', updateProfile);
router.get('/stats', getStats);

// Action pada Order/Offer
router.post('/offers/:id/accept', acceptOffer);
router.post('/orders/:id/verify-code', verifyCode);
router.post('/orders/:id/pod', uploadSingleImage, submitPod);
router.post('/orders/:id/issues', reportIssue);

export default router;
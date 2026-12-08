// src/routes/post.route.ts
import { Router } from 'express';
// Pastikan nama fungsi di sini MATCH dengan yang di controller
import { createPost, getPosts, deletePost } from '../controllers/post.controller'; 
import { authenticate } from '../middleware/auth.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';

const router = Router();

// Public
router.get('/', getPosts);

// Protected
router.post('/', authenticate, uploadSingleImage, createPost);
router.delete('/:id', authenticate, deletePost);

export default router;
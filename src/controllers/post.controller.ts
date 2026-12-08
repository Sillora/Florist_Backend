// src/controllers/post.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as postService from '../services/post.service';
import { sendSuccess } from '../utils/api-response';
import { ApiError } from '../utils/api-error'; // <--- PERBAIKAN 1: Import ApiError

export const createPost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id; 
    if (!userId) throw new ApiError(401, 'User ID tidak ditemukan dalam token'); // Sekarang ApiError dikenali

    const post = await postService.createPost(req.body, userId, req.file);
    sendSuccess(res, 201, 'Post berhasil dibuat', post);
  } catch (error) {
    next(error);
  }
};

export const getPosts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const posts = await postService.getAllPosts();
    sendSuccess(res, 200, 'Posts berhasil diambil', posts);
  } catch (error) {
    next(error);
  }
};

export const deletePost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId || !userRole) {
      throw new ApiError(401, 'Data user tidak valid dalam token');
    }

    const result = await postService.deletePost(id, userId, userRole);
    sendSuccess(res, 200, result.message);
  } catch (error) {
    next(error);
  }
};
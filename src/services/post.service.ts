// src/services/post.service.ts
import { prisma } from '../config/prisma';
import cloudinary from '../config/cloudinary';
import { uploadToCloudinary } from './cloudinary.service';
import { createPostSchema } from '../validations/post.validation';
import { ApiError } from '../utils/api-error';

/**
 * CREATE POST
 * Logic sesuai File 3.pdf:
 * 1. Validasi Input (Zod)
 * 2. Upload Buffer ke Cloudinary (jika ada file)
 * 3. Simpan URL & PublicID ke Database
 */
export const createPost = async (data: any, userId: string, file?: Express.Multer.File) => {
  // 1. Validasi Input
  const validated = createPostSchema.parse(data);
  
  let imageUrl: string | undefined;
  let publicId: string | undefined;

  // 2. Proses Upload Gambar (Jika ada)
  if (file) {
    try {
      // Memanggil helper service Cloudinary
      const uploadResult = await uploadToCloudinary(file.buffer);
      imageUrl = uploadResult.secure_url;
      publicId = uploadResult.public_id; // Penting disimpan untuk fitur delete nanti
    } catch (error) {
      throw new ApiError(500, 'Gagal mengupload gambar ke Cloudinary');
    }
  }

  // 3. Simpan ke Database (Prisma)
  // Catatan: Gunakan camelCase (imageUrl, userId) sesuai aturan Prisma Client
  return await prisma.post.create({
    data: {
      title: validated.title,
      content: validated.content,
      imageUrl,   // Field di schema: imageUrl @map("image_url")
      publicId,   // Field di schema: publicId @map("public_id")
      userId,     // Field di schema: userId @map("user_id")
    },
    include: { 
      user: { 
        select: { 
          name: true,  // Sesuai schema BLOOMMANAGE (bukan username)
          email: true 
        } 
      } 
    }
  });
};

/**
 * GET ALL POSTS
 * Mengambil semua post beserta data pembuatnya
 */
export const getAllPosts = async () => {
  return await prisma.post.findMany({
    include: { 
      user: { 
        select: { 
          name: true 
        } 
      } 
    },
    orderBy: { 
      createdAt: 'desc' // Field di schema: createdAt @map("created_at")
    }
  });
};

/**
 * DELETE POST
 * Logic Kritis:
 * 1. Cek kepemilikan post (Authorization)
 * 2. Hapus aset di Cloudinary menggunakan publicId (agar storage tidak penuh)
 * 3. Hapus record di Database
 */
export const deletePost = async (postId: string, userId: string, userRole: string) => {
  // 1. Cari data post
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: { user: true }
  });

  if (!post) {
    throw new ApiError(404, 'Post tidak ditemukan');
  }

  // 2. Authorization Check
  // Hanya pemilik post ATAU role OWNER yang boleh menghapus
  if (post.userId !== userId && userRole !== 'OWNER') {
    throw new ApiError(403, 'Akses ditolak: Anda bukan pemilik post ini');
  }

  // 3. Hapus Aset di Cloudinary (Jika ada gambar)
  if (post.publicId) {
    try {
      // Fungsi destroy dari Cloudinary SDK
      await cloudinary.uploader.destroy(post.publicId);
    } catch (error) {
      console.error('Gagal menghapus gambar di Cloudinary:', error);
      // Kita tetap lanjutkan hapus di DB meskipun cloud gagal, 
      // agar data tidak stuck ("zombie data").
    }
  }

  // 4. Hapus Data di Database
  await prisma.post.delete({
    where: { id: postId }
  });

  return { message: 'Post dan aset media berhasil dihapus' };
};
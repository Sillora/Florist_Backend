// src/controllers/auth.controller.ts
import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';
import { sendSuccess } from '../utils/api-response';

// Register
export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // PERBAIKAN 1: Tambahkan 'phone' ke destructuring
    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      throw new ApiError(400, 'Name, email, phone, dan password wajib diisi');
    }

    // Cek apakah email atau phone sudah ada
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email },
          { phone: phone }
        ]
      }
    });

    if (existingUser) throw new ApiError(409, 'Email atau Nomor Telepon sudah terdaftar');

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Simpan ke DB
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        phone, // PERBAIKAN 2: Masukkan phone
        password_hash: hashedPassword, // PERBAIKAN 3: Gunakan nama field schema (password_hash)
        role: 'CLIENT' // Default role sesuai enum
      }
    });

    sendSuccess(res, 201, 'Registrasi berhasil', { 
      id: newUser.id, 
      name: newUser.name, // PERBAIKAN 4: Gunakan 'name' bukan 'username'
      email: newUser.email,
      phone: newUser.phone
    });
  } catch (error) {
    next(error);
  }
};

// Login
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Login bisa pakai email atau phone
    const { email, phone, password } = req.body;

    if ((!email && !phone) || !password) {
      throw new ApiError(400, 'Email/Phone dan Password wajib diisi');
    }

    // Cari user berdasarkan email ATAU phone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email ? email : undefined },
          { phone: phone ? phone : undefined }
        ]
      }
    });

    if (!user) throw new ApiError(401, 'Akun tidak ditemukan');

    // PERBAIKAN 5: Cek password_hash, bukan password
    const isMatch = await bcrypt.compare(password, user.password_hash || '');
    if (!isMatch) throw new ApiError(401, 'Password salah');

    // Buat Token
    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    sendSuccess(res, 200, 'Login berhasil', { 
      token, 
      user: { 
        id: user.id, 
        name: user.name, // PERBAIKAN 6: Gunakan 'name'
        role: user.role,
        phone: user.phone
      } 
    });
  } catch (error) {
    next(error);
  }
};
// src/services/auth.service.ts
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';

export const registerUser = async (data: any) => {
  const { name, email, phone, password } = data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { phone }] }
  });
  
  if (existing) throw new ApiError(409, 'Email atau Phone sudah terdaftar');

  const hashedPassword = await bcrypt.hash(password, 10);

  return await prisma.user.create({
    data: {
      name,
      email,
      phone,
      password_hash: hashedPassword, // Fix: password -> password_hash
      role: 'CLIENT'
    },
    select: {
      id: true,
      name: true, // Fix: username -> name
      email: true,
      phone: true
    }
  });
};

export const loginUser = async (data: any) => {
  const { email, phone, password } = data;

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: email ? email : undefined },
        { phone: phone ? phone : undefined }
      ]
    }
  });

  if (!user) throw new ApiError(401, 'Akun tidak ditemukan');

  // Fix: user.password -> user.password_hash
  const isValid = await bcrypt.compare(password, user.password_hash || '');
  if (!isValid) throw new ApiError(401, 'Password salah');

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: '7d' }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name, // Fix: username -> name
      role: user.role
    }
  };
};
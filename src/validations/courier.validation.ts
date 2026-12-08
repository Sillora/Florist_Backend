// src/validations/courier.validation.ts
import { z } from 'zod';

export const updateCourierProfileSchema = z.object({
  vehicle: z.enum(['MOTOR', 'MOBIL', 'SEPEDA']).optional(),
  plate_number: z.string().min(3).optional(),
});

export const verifyCodeSchema = z.object({
  code: z.string().length(7), // Format FL-XXXX
});

export const submitPodSchema = z.object({
  receiver_name: z.string().min(2),
  pod_note: z.string().max(300).optional(),
});

export const reportIssueSchema = z.object({
  type: z.enum([
    'FLORIST_NOT_READY', 
    'CLIENT_ABSENT', 
    'ADDRESS_NOT_FOUND', 
    'DAMAGED_PRODUCT'
  ]),
  note: z.string().max(500),
});

export const withdrawSchema = z.object({
  amount: z.number().int().min(20000), 
});
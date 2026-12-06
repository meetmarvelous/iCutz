import { z } from 'zod';

export const nigerianPhoneSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/\s+/g, ''))
  .refine((val) => /^(\+234|0)?[789][01]\d{8}$/.test(val), {
    message: 'Enter a valid Nigerian mobile number (e.g. 803 456 7890).',
  });

export const authCredentialsSchema = z.object({
  role: z.enum(['CLIENT', 'BARBER']),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: nigerianPhoneSchema,
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  fullName: z.string().trim().min(2).max(80).optional(),
});

export const otpVerifySchema = z.object({
  phone: nigerianPhoneSchema,
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
});

export const passwordResetRequestSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or phone number.'),
});

export const passwordResetConfirmSchema = z.object({
  identifier: z.string().trim().min(3),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit reset code.'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const createBookingSchema = z
  .object({
    barberId: z.string().min(1),
    serviceIds: z.array(z.string().min(1)).min(1, 'Select at least one service.'),
    slotStartIso: z.string().datetime(),
    deliveryMode: z.enum(['SALON', 'HOME']),
    homeStreetAddress: z.string().trim().optional(),
    homeLandmark: z.string().trim().optional(),
    paymentGateway: z.enum(['PAYSTACK', 'FLUTTERWAVE']).default('PAYSTACK'),
    paymentChannel: z.enum(['CARD', 'BANK_TRANSFER']).default('CARD'),
    idempotencyKey: z.string().min(8),
  })
  .superRefine((data, ctx) => {
    if (data.deliveryMode === 'HOME') {
      if (!data.homeStreetAddress || data.homeStreetAddress.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['homeStreetAddress'],
          message: 'Street address is required for home service.',
        });
      }
      if (!data.homeLandmark || data.homeLandmark.length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['homeLandmark'],
          message: 'Please provide a nearby landmark or directions.',
        });
      }
    }
  });

export const checkInPinSchema = z.object({
  pin: z.string().regex(/^\d{4}$/, 'Enter the 4-digit client check-in PIN.'),
});

export const submitReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, 'Write a brief review comment.').max(500),
});

export const barberKycSubmitSchema = z.object({
  bio: z.string().trim().min(10, 'Add a brief bio (at least 10 characters).').max(400),
  city: z.string().trim().min(2),
  neighbourhood: z.string().trim().min(2),
  salonAddress: z.string().trim().min(5, 'Enter your salon or studio address.'),
  serviceRadiusKm: z.number().int().min(1).max(50),
  homeServiceSurchargeNgn: z.number().int().min(0).max(50000),
  selectedServiceIds: z.array(z.string().min(1)).min(1, 'Select at least one skill/service.'),
  governmentIdType: z.enum(['NIN', 'DRIVERS_LICENSE', 'PASSPORT']),
  governmentIdFileUri: z.string().min(1, 'Upload a government-issued ID.'),
  bankCode: z.string().min(2),
  bankName: z.string().min(2),
  accountNumber: z.string().regex(/^\d{10}$/, 'Account number must be 10 digits.'),
});

export const adminDisputeResolutionSchema = z.object({
  decision: z.enum(['RESOLVED_REFUND', 'RESOLVED_PAYOUT']),
  refundPercentage: z.number().int().min(0).max(100),
  adminNote: z.string().trim().min(5, 'Add a brief resolution note.'),
});

import { z } from 'zod';
import { appConfig } from '@/config/env';

export const createPostSchema = z.object({
  caption: z
    .string()
    .max(appConfig.maxCaptionLength, `Caption must be ${appConfig.maxCaptionLength} characters or fewer`),
  location: z.string().trim().max(120, 'Location must be 120 characters or fewer').optional(),
  visibility: z.enum(['public', 'followers']).default('public'),
});

export const commentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Write a comment first')
    .max(1000, 'Comment must be 1,000 characters or fewer'),
});

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(60, 'Name must be 60 characters or fewer'),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be 30 characters or fewer')
    .regex(/^[a-zA-Z0-9._]+$/, 'Use letters, numbers, periods or underscores only'),
  bio: z.string().max(160, 'Bio must be 160 characters or fewer').optional(),
  website: z
    .string()
    .trim()
    .max(200, 'Website must be 200 characters or fewer')
    .refine((value) => !value || /^https?:\/\/.+\..+/.test(value), 'Enter a valid URL starting with http')
    .optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be 72 characters or fewer')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password'),
  confirmation: z
    .string()
    .refine((value): boolean => value === 'DELETE', { message: 'Type DELETE to confirm' }),
});

export const deactivateAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password'),
});

export type CreatePostValues = z.infer<typeof createPostSchema>;
export type CommentValues = z.infer<typeof commentSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type DeleteAccountValues = z.infer<typeof deleteAccountSchema>;
export type DeactivateAccountValues = z.infer<typeof deactivateAccountSchema>;

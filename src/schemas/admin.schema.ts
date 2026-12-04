import { z } from 'zod';

export const adminSettingsSchema = z.object({
  siteName: z.string().trim().min(2, 'Site name is required').max(60),
  supportEmail: z.string().trim().email('Enter a valid support email'),
  registrationOpen: z.boolean(),
  maintenanceMode: z.boolean(),
  maxUploadSizeMb: z.coerce.number().min(1).max(100),
  autoModeration: z.boolean(),
});

export type AdminSettingsValues = z.infer<typeof adminSettingsSchema>;

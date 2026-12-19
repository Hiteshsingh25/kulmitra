import { z } from "zod";

export const adminLoginSchema = z.object({
  username: z.string().trim().min(3, "Username is required.").max(64),
  password: z.string().min(6, "Password is required.").max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, "Current password is required.").max(128),
  newPassword: z
    .string()
    .min(10, "New password must be at least 10 characters.")
    .max(128),
});

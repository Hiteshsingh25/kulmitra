import { z } from "zod";

export const sendOtpSchema = z.object({
  mobile: z.string().trim().min(7, "Mobile number is required.").max(20),
});

export const verifyOtpSchema = z.object({
  challengeId: z.string().trim().min(8, "Challenge ID is required."),
  mobile: z.string().trim().min(7, "Mobile number is required.").max(20),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit code."),
  name: z.string().trim().max(120).optional(),
});

export const registerPasswordSchema = z.object({
  mobile: z.string().trim().min(7, "Mobile number is required.").max(20),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(128, "Password must be 128 characters or less."),
  name: z.string().trim().max(120).optional(),
  email: z
    .union([z.string().trim().email("Enter a valid email address."), z.literal("")])
    .optional(),
});

export const loginPasswordSchema = z.object({
  mobile: z.string().trim().min(7, "Mobile number is required.").max(20),
  password: z.string().min(1, "Password is required.").max(128),
});

export const setPasswordSchema = z.object({
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(128, "Password must be 128 characters or less."),
});

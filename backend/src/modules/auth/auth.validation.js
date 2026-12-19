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

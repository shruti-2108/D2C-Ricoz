import { z } from "zod";
export const paymentMethodSchema = z.enum(["UPI", "QR", "CARD", "NETBANKING", "COD"]);
const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
export const cartLineSchema = z.object({ variantId: objectId, quantity: z.number().int().min(1).max(10) });
export const cartValidateSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(20),
  paymentMethod: paymentMethodSchema.default("UPI"),
});
export const pincodeSchema = z.string().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit pincode");
const phone = z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");
export const addressSchema = z.object({
  label: z.string().trim().max(30).optional(),
  fullName: z.string().trim().min(2, "Enter the recipient name").max(100),
  phone,
  house: z.string().trim().min(1, "Enter house / flat number").max(120),
  street: z.string().trim().min(2, "Enter street / locality").max(160),
  landmark: z.string().trim().max(120).optional(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: pincodeSchema,
  isDefault: z.boolean().optional(),
});
const password = z.string().min(8, "At least 8 characters").max(72, "At most 72 characters")
  .regex(/[A-Za-z]/, "Include a letter").regex(/\d/, "Include a number");
export const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone, password, confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(72) });
export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email() });
export const resetSchema = z.object({
  email: z.string().trim().toLowerCase().email(), code: z.string().regex(/^\d{6}$/), password, confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
export const profileSchema = z.object({ fullName: z.string().trim().min(2).max(100).optional(), phone: phone.optional() });
export const checkoutPlaceSchema = z.object({
  addressId: objectId, method: paymentMethodSchema, couponCode: z.string().trim().max(30).optional(), idempotencyKey: z.string().min(8).max(64),
});
export const paymentAttemptSchema = z.object({
  method: z.enum(["UPI", "QR", "CARD"]), app: z.enum(["GPAY", "PHONEPE", "PAYTM"]).optional(),
  outcome: z.enum(["success", "failure"]).default("success"), idempotencyKey: z.string().min(8).max(64),
});

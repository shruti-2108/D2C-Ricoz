import { Schema, model } from "mongoose";

export const ADMIN_ROLES = ["SUPER_ADMIN", "BUSINESS_ADMIN", "OPERATIONS", "INVENTORY_MANAGER", "COMPLIANCE_MANAGER", "CUSTOMER_SUPPORT", "CONTENT_EDITOR", "FINANCE"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

// Customer = "User" in the spec. No children's data is stored.
const customerSchema = new Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  wishlist: [{ type: Schema.Types.ObjectId, ref: "Product" }],
  isBlocked: { type: Boolean, default: false },
  resetCodeHash: { type: String, select: false }, resetExpires: { type: Date, select: false },
  lastLoginAt: Date, deletedAt: Date,
}, { timestamps: true });

const addressSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
  label: { type: String, default: "Home" },
  fullName: { type: String, required: true }, phone: { type: String, required: true },
  house: { type: String, required: true }, street: { type: String, required: true }, landmark: String,
  city: { type: String, required: true }, state: { type: String, required: true }, pincode: { type: String, required: true },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

const adminSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  fullName: { type: String, required: true },
  role: { type: String, enum: ADMIN_ROLES, required: true },
  isActive: { type: Boolean, default: true }, lastLoginAt: Date,
}, { timestamps: true });

const reviewSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  orderId: { type: Schema.Types.ObjectId, ref: "Order" },
  authorName: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, required: true }, body: { type: String, required: true },
  status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING", index: true },
}, { timestamps: true });

const ticketSchema = new Schema({
  publicRef: { type: String, required: true, unique: true },
  customerId: { type: Schema.Types.ObjectId, ref: "Customer" },
  subject: { type: String, required: true }, message: { type: String, required: true },
  status: { type: String, enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"], default: "OPEN" },
}, { timestamps: true });

const auditSchema = new Schema({
  adminUserId: { type: Schema.Types.ObjectId, ref: "AdminUser" },
  action: { type: String, required: true }, resourceType: { type: String, required: true }, resourceId: String,
  before: Schema.Types.Mixed, after: Schema.Types.Mixed, ip: String, prevHash: String, hash: { type: String, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
auditSchema.index({ resourceType: 1, resourceId: 1 });

export const Customer = model("Customer", customerSchema);
export const Address = model("Address", addressSchema);
export const AdminUser = model("AdminUser", adminSchema);
export const Review = model("Review", reviewSchema);
export const SupportTicket = model("SupportTicket", ticketSchema);
export const AuditLog = model("AuditLog", auditSchema);

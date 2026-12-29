import { Schema, model } from "mongoose";

// A Batch is one manufacturing lot. Stock is tracked per (batch, variant) so one lot can cover several pack sizes.
const batchSchema = new Schema({
  batchNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
  mfdDate: { type: Date, required: true },
  expiryDate: { type: Date, required: true, index: true },
  isRecalled: { type: Boolean, default: false },
  recallNote: String,
}, { timestamps: true });

const batchStockSchema = new Schema({
  batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true },
  variantId: { type: Schema.Types.ObjectId, required: true, index: true }, // Product.variants._id
  onHand: { type: Number, required: true, min: 0 },
  reserved: { type: Number, default: 0, min: 0 },
  lowStockThreshold: { type: Number, default: 20 },
}, { timestamps: true });
batchStockSchema.index({ batchId: 1, variantId: 1 }, { unique: true });

const reservationSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
  batchStockId: { type: Schema.Types.ObjectId, ref: "BatchStock", required: true },
  quantity: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ["ACTIVE", "CONFIRMED", "RELEASED", "EXPIRED"], default: "ACTIVE" },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });
reservationSchema.index({ status: 1, expiresAt: 1 });

const adjustmentSchema = new Schema({
  batchStockId: { type: Schema.Types.ObjectId, ref: "BatchStock", required: true },
  delta: { type: Number, required: true },
  reason: { type: String, required: true },
  adminUserId: { type: Schema.Types.ObjectId, ref: "AdminUser" },
}, { timestamps: true });

export const Batch = model("Batch", batchSchema);
export const BatchStock = model("BatchStock", batchStockSchema);
export const StockReservation = model("StockReservation", reservationSchema);
export const InventoryAdjustment = model("InventoryAdjustment", adjustmentSchema);

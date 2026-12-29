import { Schema, model } from "mongoose";

export const ORDER_STATUSES = ["ORDER_PLACED", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const PAYMENT_STATUSES = ["PENDING", "SUCCESS", "FAILED", "CANCELLED", "REFUNDED"] as const;
const money = { type: Number, default: 0, min: 0 };

const artSnap = new Schema({ type: { type: String }, color: String }, { _id: false });
const itemSchema = new Schema({ // purchase-time snapshot: later catalog edits never change past orders
  productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  variantId: { type: Schema.Types.ObjectId, required: true },
  slug: String, title: String, variantTitle: String, sachetCount: Number,
  art: artSnap,
  quantity: { type: Number, required: true, min: 1 },
  unitPricePaise: { type: Number, required: true },
  allocations: [{ batchStockId: { type: Schema.Types.ObjectId, ref: "BatchStock" }, quantity: Number }],
});
const addressSnap = new Schema({ fullName: String, phone: String, house: String, street: String, landmark: String, city: String, state: String, pincode: String }, { _id: false });

const orderSchema = new Schema({
  publicId: { type: String, required: true, unique: true },
  customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
  status: { type: String, enum: ORDER_STATUSES, default: "ORDER_PLACED", index: true },
  paymentMethod: { type: String, enum: ["UPI", "QR", "CARD", "NETBANKING", "COD"], required: true },
  paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "PENDING" },
  items: [itemSchema],
  subtotalPaise: money, discountPaise: money, codFeePaise: money, shippingPaise: money, taxPaise: money,
  totalPaise: { type: Number, required: true },
  coupon: { code: String, discountPaise: Number },
  shippingAddress: addressSnap,
  idempotencyKey: { type: String, unique: true, sparse: true },
  history: [{ status: String, actor: String, note: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true });
orderSchema.index({ status: 1, createdAt: -1 });

// Simulated payments are always flagged isSimulated; COD is a separate, non-simulated kind.
const paymentSchema = new Schema({
  paymentId: { type: String, required: true, unique: true },
  orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
  method: { type: String, enum: ["UPI", "QR", "CARD", "NETBANKING", "COD"], required: true },
  app: String,
  amountPaise: { type: Number, required: true },
  status: { type: String, enum: PAYMENT_STATUSES, required: true },
  txnRef: String, failureReason: String,
  isSimulated: { type: Boolean, default: true }, testMode: { type: Boolean, default: false },
  idempotencyKey: { type: String, unique: true, sparse: true },
}, { timestamps: true });

const refundSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  paymentId: { type: Schema.Types.ObjectId, ref: "Payment", required: true },
  amountPaise: { type: Number, required: true }, reason: { type: String, required: true },
  status: { type: String, enum: ["REQUESTED", "COMPLETED", "REJECTED"], default: "REQUESTED" },
  isSimulated: { type: Boolean, default: true },
}, { timestamps: true });

const webhookSchema = new Schema({ gateway: { type: String, required: true }, eventId: { type: String, required: true }, eventType: String, payload: Schema.Types.Mixed }, { timestamps: true });
webhookSchema.index({ gateway: 1, eventId: 1 }, { unique: true });

const shipmentSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  carrier: { type: String, required: true }, awbCode: { type: String, required: true, unique: true },
  trackingUrl: String, status: { type: String, default: "MANIFESTED" }, estimatedDelivery: Date,
  events: [{ status: String, location: String, at: Date }],
}, { timestamps: true });

const couponSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ["PERCENT", "FLAT"], required: true },
  value: { type: Number, required: true },           // PERCENT: 1-100, FLAT: paise
  maxDiscountPaise: Number, minCartPaise: { type: Number, default: 0 },
  maxUses: Number, usedCount: { type: Number, default: 0 },
  startsAt: Date, endsAt: Date, isActive: { type: Boolean, default: true },
}, { timestamps: true });

const cartSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, unique: true },
  items: [{ variantId: { type: Schema.Types.ObjectId, required: true }, quantity: { type: Number, min: 1, max: 10, required: true }, _id: false }],
  couponCode: String,
}, { timestamps: true });

export const Order = model("Order", orderSchema);
export const Payment = model("Payment", paymentSchema);
export const Refund = model("Refund", refundSchema);
export const WebhookEvent = model("WebhookEvent", webhookSchema);
export const Shipment = model("Shipment", shipmentSchema);
export const Coupon = model("Coupon", couponSchema);
export const Cart = model("Cart", cartSchema);

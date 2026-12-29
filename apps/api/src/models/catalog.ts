import { Schema, model } from "mongoose";

const artSchema = new Schema({ type: { type: String, enum: ["pouch", "bag", "box", "sachets"], default: "pouch" }, color: { type: String, default: "#234C3A" } }, { _id: false });
const variantSchema = new Schema({
  sku: { type: String, required: true },
  title: { type: String, required: true },              // pack label shown to customers, e.g. "30 sachets" or "200 g"
  sachetCount: { type: Number, default: 0, min: 0 },    // 0 = not a sachet pack (hides per-day pricing)
  pricePaise: { type: Number, required: true, min: 0 },
  compareAtPricePaise: Number,
  isDefault: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
});
const productSchema = new Schema({
  sku: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: String,
  categoryId: { type: Schema.Types.ObjectId, ref: "Category", index: true },
  images: [{ url: String, alt: String }],
  art: { type: artSchema, default: () => ({}) }, // conceptual packaging art
  nutrition: { type: Schema.Types.Mixed, default: null }, // null until formulation approved
  variants: [variantSchema],
  isActive: { type: Boolean, default: false, index: true },
  deletedAt: Date,
}, { timestamps: true });
const categorySchema = new Schema({
  name: { type: String, required: true }, slug: { type: String, required: true, unique: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true });

export const Product = model("Product", productSchema);
export const Category = model("Category", categorySchema);

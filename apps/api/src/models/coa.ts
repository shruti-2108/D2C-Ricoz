import { Schema, model } from "mongoose";
const resultSchema = new Schema({
  parameter: { type: String, required: true },
  specification: { type: String, required: true },
  resultValue: { type: String, required: true },
  unit: String,
  outcome: { type: String, enum: ["PASS", "FAIL", "PENDING"], required: true },
});
const coaSchema = new Schema({
  batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
  status: { type: String, enum: ["DRAFT", "PENDING_VERIFICATION", "VERIFIED", "PUBLISHED", "REVOKED"], default: "DRAFT" },
  labName: { type: String, required: true },
  nablCertNumber: String,          // only from a real certificate
  testedOn: Date,
  pdfKey: String,                  // S3 key
  verifiedBy: { type: Schema.Types.ObjectId, ref: "AdminUser" },
  publishedAt: Date,
  isDemo: { type: Boolean, default: false }, // seed records are always flagged
  results: [resultSchema],
}, { timestamps: true });
export const CoaDocument = model("CoaDocument", coaSchema);

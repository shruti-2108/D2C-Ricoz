import { Router } from "express";
import { z } from "zod";
import { Batch, CoaDocument } from "../../models";
import { validate } from "../../middleware/error";
export const qualityRouter = Router();
const q = z.object({ batch: z.string().trim().min(3).max(64) });

// NOT_FOUND | PENDING | RECALLED | PUBLISHED. Never invents results; demo records are flagged.
qualityRouter.get("/verify", validate(q, "query"), async (req, res, next) => {
  try {
    const { batch } = (req as any).valid as z.infer<typeof q>;
    const b = await Batch.findOne({ batchNumber: batch.toUpperCase() }).lean();
    if (!b) return res.status(404).json({ status: "NOT_FOUND", message: "Batch number not found. Please double-check the code printed on your RICOZ box." });
    if (b.isRecalled) return res.json({ status: "RECALLED", batchNumber: b.batchNumber, note: b.recallNote });
    const coa = await CoaDocument.findOne({ batchId: b._id, status: "PUBLISHED" }).sort({ createdAt: -1 }).lean();
    if (!coa) return res.json({ status: "PENDING", batchNumber: b.batchNumber, message: "The lab report for this batch is awaiting verification." });
    res.json({ status: "PUBLISHED", batchNumber: b.batchNumber, mfdDate: b.mfdDate, expiryDate: b.expiryDate,
      lab: { name: coa.labName, nablCertNumber: coa.nablCertNumber }, testedOn: coa.testedOn, publishedAt: coa.publishedAt,
      isDemo: coa.isDemo, results: coa.results.map((r: any) => ({ id: String(r._id), ...r, _id: undefined })), pdfAvailable: Boolean(coa.pdfKey) });
  } catch (e) { next(e); }
});

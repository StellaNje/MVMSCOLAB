// ─── OCR ID Scanner Router ────────────────────────────────────────────────────
// Uses Tesseract.js for air-gapped OCR (no cloud APIs).
// Accepts base64 image, returns extracted name + ID number.
import { z } from "zod";
import { router, gateProcedure, auditLog } from "../trpc.js";

export const ocrRouter = router({
    // ─── Scan ID Card ─────────────────────────────────────────────────────────
    scanId: gateProcedure
        .input(z.object({
            imageBase64: z.string().min(100, "Image data required"),
        }))
        .mutation(async ({ input, ctx }) => {
            try {
                // Dynamic import to avoid loading Tesseract on startup
                const Tesseract = await import("tesseract.js");

                const { data } = await Tesseract.recognize(
                    Buffer.from(input.imageBase64, "base64"),
                    "eng",
                    {
                        logger: () => { }, // suppress progress logs
                    }
                );

                const text = data.text;

                // Extract Kenyan ID patterns
                const idMatch = text.match(/\b(\d{7,8})\b/);
                const idNumber = idMatch?.[1] ?? "";

                // Try to extract name (usually in uppercase block)
                const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
                const nameLines = lines.filter(
                    (l) =>
                        /^[A-Z\s]{3,}$/.test(l) &&
                        !/^\d+$/.test(l) &&
                        !l.includes("REPUBLIC") &&
                        !l.includes("KENYA") &&
                        !l.includes("NATIONAL") &&
                        !l.includes("IDENTITY")
                );
                const fullName = nameLines.join(" ").trim();

                await auditLog(ctx, "OCR_ID_SCANNED", {
                    extra: {
                        extractedId: idNumber,
                        extractedName: fullName,
                        textLength: text.length,
                    },
                });

                return {
                    fullName,
                    idNumber,
                    rawText: text,
                    confidence: data.confidence,
                };
            } catch (err) {
                return {
                    fullName: "",
                    idNumber: "",
                    rawText: "",
                    confidence: 0,
                    error: "OCR processing failed. Please enter details manually.",
                };
            }
        }),
});

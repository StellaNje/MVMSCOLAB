// ─── Gate Pass PDF Generator ──────────────────────────────────────────────────
import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import QRCode from "qrcode";
import { router, gateProcedure } from "../trpc.js";
import { db } from "../db/index.js";
import { visits, visitors } from "../db/schema.js";

export const gatePassRouter = router({
    // ─── Generate Gate Pass (returns HTML string for printing) ─────────────────
    generate: gateProcedure
        .input(z.object({ visitId: z.number() }))
        .mutation(async ({ input }) => {
            const visit = await db.query.visits.findFirst({
                where: eq(visits.id, input.visitId),
            });
            if (!visit) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Visit not found." });
            }

            const visitor = await db.query.visitors.findFirst({
                where: eq(visitors.id, visit.visitorId),
            });
            if (!visitor) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Visitor not found." });
            }

            // Generate QR code as data URL
            const qrDataUrl = await QRCode.toDataURL(
                JSON.stringify({
                    code: visit.gatePassCode,
                    visitor: visitor.fullName,
                    id: visitor.idNumber,
                    timeIn: visit.timeIn?.toISOString(),
                }),
                { width: 200, margin: 1 }
            );

            // Generate printable HTML gate pass
            const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><title>Gate Pass - ${visit.gatePassCode}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', sans-serif; width: 400px; padding: 24px; }
  .header { text-align: center; border-bottom: 3px solid #1a2744; padding-bottom: 12px; margin-bottom: 16px; }
  .header h1 { font-size: 14px; color: #1a2744; letter-spacing: 2px; text-transform: uppercase; }
  .header h2 { font-size: 20px; color: #c0392b; font-weight: 800; margin-top: 4px; }
  .flag { display: flex; height: 4px; margin-bottom: 12px; }
  .flag div { flex: 1; }
  .code { text-align: center; font-size: 28px; font-weight: 900; color: #1a2744; letter-spacing: 4px; margin: 12px 0; font-family: monospace; }
  .field { margin-bottom: 8px; }
  .field label { font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #666; display: block; }
  .field p { font-size: 13px; font-weight: 600; color: #111; }
  .row { display: flex; gap: 16px; }
  .row .field { flex: 1; }
  .qr { text-align: center; margin: 16px 0; }
  .footer { text-align: center; font-size: 8px; color: #999; margin-top: 16px; border-top: 1px solid #ddd; padding-top: 8px; }
  .status { display: inline-block; background: #059669; color: white; font-size: 10px; padding: 2px 8px; border-radius: 4px; font-weight: 700; }
</style></head><body>
  <div class="flag"><div style="background:#c0392b"></div><div style="background:#87ceeb"></div><div style="background:#1a2744"></div></div>
  <div class="header">
    <h1>Kenya Defence Forces</h1>
    <h2>VISITOR GATE PASS</h2>
  </div>
  <div class="code">${visit.gatePassCode}</div>
  <div class="field"><label>Full Name</label><p>${visitor.fullName}</p></div>
  <div class="row">
    <div class="field"><label>ID Number</label><p>${visitor.idNumber}</p></div>
    <div class="field"><label>Mobile</label><p>${visitor.mobileNumber ?? "—"}</p></div>
  </div>
  <div class="row">
    <div class="field"><label>Host Officer</label><p>${visit.hostRank ?? ""} ${visit.hostName ?? "—"}</p></div>
    <div class="field"><label>Unit</label><p>${visit.hostUnit ?? "—"}</p></div>
  </div>
  <div class="field"><label>Purpose</label><p>${visit.purpose ?? "—"}</p></div>
  <div class="row">
    <div class="field"><label>Time In</label><p>${visit.timeIn?.toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" }) ?? "—"}</p></div>
    <div class="field"><label>Vehicle</label><p>${visit.vehicleRegNumber ?? "—"}</p></div>
  </div>
  <div class="field"><label>Status</label><span class="status">CHECKED IN</span></div>
  <div class="qr"><img src="${qrDataUrl}" alt="QR Code" width="150" height="150"/></div>
  <div class="footer">
    <p>This gate pass is valid for this visit only. Must be surrendered upon exit.</p>
    <p>Generated: ${new Date().toLocaleString("en-GB")} | MVMS v1.0</p>
  </div>
</body></html>`;

            return {
                html,
                gatePassCode: visit.gatePassCode,
                visitorName: visitor.fullName,
            };
        }),
});

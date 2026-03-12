import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import axios from "axios";

export interface GatePassData {
  gatePassCode: string;
  visitId: number;
  visitorName: string;
  visitorIdNumber: string;
  visitorMobile?: string | null;
  visitorOrganization?: string | null;
  vehicleRegNumber?: string | null;
  hostName?: string | null;
  hostServiceNumber?: string | null;
  hostRank?: string | null;
  hostUnit?: string | null;
  purpose?: string | null;
  timeIn?: Date | null;
  timeOut?: Date | null;
  status: string;
  photoUrl?: string | null;
  idCardImageUrl?: string | null;
  issuedBy?: string | null;
  issuedByRank?: string | null;
}

function formatDateTimeStr(d: Date | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
}

function formatDateStr(d: Date | null | undefined): string {
  if (!d) return new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

async function fetchImageBuffer(url: string): Promise<Buffer | null> {
  try {
    if (url.startsWith("data:")) {
      const base64Data = url.split(",")[1];
      if (!base64Data) return null;
      return Buffer.from(base64Data, "base64");
    }
    const response = await axios.get(url, { responseType: "arraybuffer", timeout: 8000 });
    return Buffer.from(response.data);
  } catch {
    return null;
  }
}

export async function generateGatePassPdf(data: GatePassData): Promise<Buffer> {
  // Generate QR code as PNG buffer
  const qrContent = JSON.stringify({
    code: data.gatePassCode,
    visitId: data.visitId,
    visitor: data.visitorName,
    idNo: data.visitorIdNumber,
    timeIn: data.timeIn ? new Date(data.timeIn).toISOString() : null,
  });
  const qrBuffer = await QRCode.toBuffer(qrContent, {
    type: "png", width: 120, margin: 1,
    color: { dark: "#1e3a5f", light: "#ffffff" },
  });

  // Fetch visitor photo if available
  let photoBuffer: Buffer | null = null;
  if (data.photoUrl) {
    photoBuffer = await fetchImageBuffer(data.photoUrl);
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A5",
      margins: { top: 30, bottom: 30, left: 35, right: 35 },
      info: {
        Title: `Gate Pass - ${data.gatePassCode}`,
        Author: "Military Visitor Management System",
        Subject: `Visitor Gate Pass for ${data.visitorName}`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const W = doc.page.width;
    const margin = 35;
    const contentWidth = W - margin * 2;

    // ─── Colours ─────────────────────────────────────────────────────────────
    const navyBlue = "#1e3a5f";
    const gold = "#c9a84c";
    const lightGray = "#f5f5f5";
    const darkGray = "#333333";
    const midGray = "#666666";
    const borderGray = "#cccccc";

    // ─── Header Band ─────────────────────────────────────────────────────────
    doc.rect(0, 0, W, 72).fill(navyBlue);

    // Top accent line (gold)
    doc.rect(0, 0, W, 4).fill(gold);

    // Title
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(14)
      .text("MILITARY VISITOR MANAGEMENT SYSTEM", margin, 14, { width: contentWidth, align: "center" });

    doc.fillColor(gold)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("OFFICIAL GATE PASS — RESTRICTED DOCUMENT", margin, 32, { width: contentWidth, align: "center" });

    // Gate pass code badge
    const codeBoxW = 130;
    const codeBoxX = (W - codeBoxW) / 2;
    doc.roundedRect(codeBoxX, 44, codeBoxW, 20, 4).fill(gold);
    doc.fillColor(navyBlue)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(data.gatePassCode, codeBoxX, 49, { width: codeBoxW, align: "center" });

    // ─── Status Banner ────────────────────────────────────────────────────────
    const statusColors: Record<string, string> = {
      checked_in: "#16a34a",
      checked_out: "#6b7280",
      pre_registered: "#d97706",
      cancelled: "#dc2626",
    };
    const statusLabels: Record<string, string> = {
      checked_in: "ACTIVE — ON PREMISES",
      checked_out: "CHECKED OUT",
      pre_registered: "PRE-REGISTERED — AWAITING ARRIVAL",
      cancelled: "CANCELLED",
    };
    const statusColor = statusColors[data.status] ?? "#6b7280";
    const statusLabel = statusLabels[data.status] ?? data.status.toUpperCase().replace(/_/g, " ");

    doc.rect(0, 72, W, 16).fill(statusColor);
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .text(statusLabel, 0, 76, { width: W, align: "center" });

    // ─── Body ─────────────────────────────────────────────────────────────────
    let y = 96;

    // Photo area + visitor info side by side
    const photoSize = 75;
    const photoX = margin;
    const infoX = margin + photoSize + 12;
    const infoWidth = contentWidth - photoSize - 12;

    // Photo box
    doc.roundedRect(photoX, y, photoSize, photoSize, 4)
      .lineWidth(1.5)
      .strokeColor(navyBlue)
      .stroke();

    if (photoBuffer) {
      try {
        doc.image(photoBuffer, photoX + 2, y + 2, { width: photoSize - 4, height: photoSize - 4, cover: [photoSize - 4, photoSize - 4] });
      } catch {
        // fallback label
        doc.fillColor(midGray).font("Helvetica").fontSize(7).text("PHOTO", photoX, y + 32, { width: photoSize, align: "center" });
      }
    } else {
      doc.fillColor(lightGray).roundedRect(photoX + 2, y + 2, photoSize - 4, photoSize - 4, 3).fill();
      doc.fillColor(midGray).font("Helvetica").fontSize(7).text("NO PHOTO", photoX, y + 32, { width: photoSize, align: "center" });
    }

    // Visitor name and ID
    doc.fillColor(navyBlue)
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(data.visitorName.toUpperCase(), infoX, y, { width: infoWidth });

    y += 16;
    doc.fillColor(midGray)
      .font("Helvetica")
      .fontSize(8)
      .text(`ID: ${data.visitorIdNumber}`, infoX, y, { width: infoWidth });

    if (data.visitorOrganization) {
      y += 11;
      doc.fillColor(darkGray).font("Helvetica").fontSize(8)
        .text(data.visitorOrganization, infoX, y, { width: infoWidth });
    }

    if (data.visitorMobile) {
      y += 11;
      doc.fillColor(darkGray).font("Helvetica").fontSize(8)
        .text(`Mobile: ${data.visitorMobile}`, infoX, y, { width: infoWidth });
    }

    if (data.vehicleRegNumber) {
      y += 11;
      doc.fillColor(darkGray).font("Helvetica").fontSize(8)
        .text(`Vehicle: ${data.vehicleRegNumber}`, infoX, y, { width: infoWidth });
    }

    // Move y below photo box
    y = 96 + photoSize + 14;

    // ─── Divider ──────────────────────────────────────────────────────────────
    doc.moveTo(margin, y).lineTo(W - margin, y).lineWidth(0.5).strokeColor(gold).stroke();
    y += 10;

    // ─── Host Officer Section ─────────────────────────────────────────────────
    doc.fillColor(navyBlue).font("Helvetica-Bold").fontSize(8)
      .text("PERSON TO SEE", margin, y);
    y += 12;

    const hostLine = [
      data.hostRank,
      data.hostName,
      data.hostServiceNumber ? `(${data.hostServiceNumber})` : null,
      data.hostUnit ? `| ${data.hostUnit}` : null,
    ].filter(Boolean).join(" ");

    doc.fillColor(darkGray).font("Helvetica").fontSize(9)
      .text(hostLine || "—", margin, y, { width: contentWidth });
    y += 16;

    // ─── Visit Details Grid ───────────────────────────────────────────────────
    doc.moveTo(margin, y).lineTo(W - margin, y).lineWidth(0.5).strokeColor(borderGray).stroke();
    y += 8;

    const col1X = margin;
    const col2X = margin + contentWidth / 2 + 5;
    const colW = contentWidth / 2 - 5;

    const fields: [string, string][] = [
      ["TIME IN", formatDateTimeStr(data.timeIn)],
      ["TIME OUT", formatDateTimeStr(data.timeOut)],
      ["DATE ISSUED", formatDateStr(data.timeIn)],
      ["STATUS", (statusLabels[data.status] ?? data.status).replace(" — ", "\n")],
    ];

    for (let i = 0; i < fields.length; i += 2) {
      const [label1, val1] = fields[i]!;
      const [label2, val2] = fields[i + 1] ?? ["", ""];

      doc.fillColor(midGray).font("Helvetica-Bold").fontSize(6.5)
        .text(label1, col1X, y, { width: colW });
      doc.fillColor(darkGray).font("Helvetica").fontSize(8.5)
        .text(val1, col1X, y + 8, { width: colW });

      if (label2) {
        doc.fillColor(midGray).font("Helvetica-Bold").fontSize(6.5)
          .text(label2, col2X, y, { width: colW });
        doc.fillColor(darkGray).font("Helvetica").fontSize(8.5)
          .text(val2, col2X, y + 8, { width: colW });
      }

      y += 26;
    }

    // ─── Purpose ─────────────────────────────────────────────────────────────
    if (data.purpose) {
      doc.moveTo(margin, y).lineTo(W - margin, y).lineWidth(0.5).strokeColor(borderGray).stroke();
      y += 8;
      doc.fillColor(midGray).font("Helvetica-Bold").fontSize(6.5).text("PURPOSE OF VISIT", margin, y);
      y += 10;
      doc.fillColor(darkGray).font("Helvetica").fontSize(8)
        .text(data.purpose, margin, y, { width: contentWidth, lineGap: 2 });
      y += doc.heightOfString(data.purpose, { width: contentWidth }) + 10;
    }

    // ─── QR Code + Signature Block ────────────────────────────────────────────
    const qrSize = 65;
    const qrX = W - margin - qrSize;
    const sigY = Math.max(y + 5, doc.page.height - doc.page.margins.bottom - 90);

    // QR code
    doc.image(qrBuffer, qrX, sigY, { width: qrSize, height: qrSize });
    doc.fillColor(midGray).font("Helvetica").fontSize(6)
      .text("Scan to verify", qrX, sigY + qrSize + 2, { width: qrSize, align: "center" });

    // Signature block
    const sigX = margin;
    const sigWidth = W - margin * 2 - qrSize - 15;
    const sigLineY = sigY + 50;

    doc.moveTo(sigX, sigLineY).lineTo(sigX + sigWidth, sigLineY).lineWidth(0.5).strokeColor(borderGray).stroke();
    doc.fillColor(midGray).font("Helvetica-Bold").fontSize(6.5)
      .text("AUTHORISED BY", sigX, sigLineY + 4, { width: sigWidth });

    if (data.issuedBy) {
      doc.fillColor(darkGray).font("Helvetica").fontSize(8)
        .text(`${data.issuedByRank ? data.issuedByRank + " " : ""}${data.issuedBy}`, sigX, sigLineY + 14, { width: sigWidth });
    }

    // ─── Footer ───────────────────────────────────────────────────────────────
    const footerY = doc.page.height - doc.page.margins.bottom - 18;
    doc.rect(0, footerY, W, 18).fill(navyBlue);
    doc.rect(0, footerY + 14, W, 4).fill(gold);

    doc.fillColor("#ffffff").font("Helvetica").fontSize(6.5)
      .text(
        `This gate pass is valid only for the visit period stated above. Any misuse is a criminal offence.  |  Generated: ${new Date().toLocaleString("en-GB")}`,
        0, footerY + 4, { width: W, align: "center" }
      );

    doc.end();
  });
}

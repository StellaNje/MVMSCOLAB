
import { trpc } from "@/lib/trpc";
import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Download, ExternalLink, QrCode, RefreshCw, Shield, Smartphone, Users,
} from "lucide-react";
import { toast } from "sonner";

const KDF_LOGO = "https://d2xsxph8kpxj0f.cloudfront.net/310519663040608424/D9HyU32rbzwGnoTxapoVoq/KDF_71e1d833.png";

// Dynamically import qrcode library
declare global {
  interface Window {
    QRCode: any;
  }
}

export default function QrManagement() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [qrGenerated, setQrGenerated] = useState(false);

  const { data: stats } = trpc.visits.stats.useQuery();
  const { data: pending = [] } = trpc.preRegistrations.pending.useQuery();

  // Determine the public URL for the QR code
  const registrationUrl = `${window.location.origin}/qr-register`;

  useEffect(() => {
    generateQrCode();
  }, []);

  async function generateQrCode() {
    try {
      // Use the qrcode npm package via dynamic import
      const QRCode = await import("qrcode");
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Generate QR code on canvas
      await QRCode.toCanvas(canvas, registrationUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: "#0f1f4b",
          light: "#ffffff",
        },
        errorCorrectionLevel: "H",
      });

      setQrGenerated(true);

      // Create branded PNG with KDF logo overlay
      const branded = await createBrandedQr(canvas, registrationUrl);
      setQrUrl(branded);
    } catch (err) {
      console.error("QR generation error:", err);
      toast.error("Failed to generate QR code");
    }
  }

  async function createBrandedQr(qrCanvas: HTMLCanvasElement, url: string): Promise<string> {
    const size = 500;
    const offscreen = document.createElement("canvas");
    offscreen.width = size;
    offscreen.height = 620;
    const ctx = offscreen.getContext("2d")!;

    // Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, 620);

    // KDF flag stripe top (3 bands)
    const stripeH = 12;
    ctx.fillStyle = "#c0392b"; ctx.fillRect(0, 0, size / 3, stripeH);
    ctx.fillStyle = "#87ceeb"; ctx.fillRect(size / 3, 0, size / 3, stripeH);
    ctx.fillStyle = "#1a2744"; ctx.fillRect((size / 3) * 2, 0, size / 3, stripeH);

    // Navy header background
    ctx.fillStyle = "#0f1f4b";
    ctx.fillRect(0, stripeH, size, 90);

    // KDF Logo (load image)
    const logo = new Image();
    logo.crossOrigin = "anonymous";
    await new Promise<void>((resolve) => {
      logo.onload = () => resolve();
      logo.onerror = () => resolve();
      logo.src = KDF_LOGO;
    });
    if (logo.complete && logo.naturalWidth > 0) {
      // White circle behind logo
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, stripeH + 45, 34, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      // Gold ring
      ctx.strokeStyle = "#d4a017";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      ctx.drawImage(logo, size / 2 - 26, stripeH + 19, 52, 52);
    }

    // Header text
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "bold 11px Arial";
    ctx.textAlign = "center";
    ctx.fillText("KENYA DEFENCE FORCES", size / 2, stripeH + 16);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Arial";
    ctx.fillText("Visitor Management System", size / 2, stripeH + 96);

    // QR code area
    const qrSize = 300;
    const qrX = (size - qrSize) / 2;
    const qrY = stripeH + 110;
    // QR border/shadow
    ctx.shadowColor = "rgba(0,0,0,0.12)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24, 16);
    ctx.fill();
    ctx.shadowBlur = 0;
    // Draw QR
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    // "Scan to Pre-Register" label
    ctx.fillStyle = "#1a2744";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Scan to Pre-Register Your Visitor", size / 2, qrY + qrSize + 36);

    // URL label
    ctx.fillStyle = "#666666";
    ctx.font = "11px Arial";
    ctx.fillText(url, size / 2, qrY + qrSize + 56);

    // Instructions
    ctx.fillStyle = "#888888";
    ctx.font = "11px Arial";
    ctx.fillText("Point your phone camera at this code to open the registration form", size / 2, qrY + qrSize + 76);

    // Bottom stripe
    ctx.fillStyle = "#c0392b"; ctx.fillRect(0, 608, size / 3, 12);
    ctx.fillStyle = "#87ceeb"; ctx.fillRect(size / 3, 608, size / 3, 12);
    ctx.fillStyle = "#1a2744"; ctx.fillRect((size / 3) * 2, 608, size / 3, 12);

    return offscreen.toDataURL("image/png");
  }

  function downloadQr() {
    if (!qrUrl) return;
    const a = document.createElement("a");
    a.href = qrUrl;
    a.download = "KDF-VMS-QR-PreRegistration.png";
    a.click();
    toast.success("QR code downloaded successfully");
  }

  function printQr() {
    if (!qrUrl) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html><head><title>KDF VMS QR Code</title>
      <style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f5f5f5;}
      img{max-width:500px;box-shadow:0 4px 20px rgba(0,0,0,0.15);border-radius:12px;}
      @media print{body{background:white;}img{box-shadow:none;}}</style>
      </head><body><img src="${qrUrl}" onload="window.print();window.close();" /></body></html>
    `);
    win.document.close();
  }

  return (
    <>
      <div className="space-y-6 max-w-4xl">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <QrCode size={24} style={{ color: "var(--kdf-crimson)" }} />
            QR Pre-Registration Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Share this QR code with military officers so they can pre-register visitors directly from their phones — no system login required.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* QR Code Card */}
          <Card className="border-border shadow-sm" style={{ borderTop: "4px solid var(--kdf-navy)" }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <QrCode size={16} style={{ color: "var(--kdf-navy)" }} />
                Visitor Pre-Registration QR Code
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              {/* Hidden canvas for QR generation */}
              <canvas ref={canvasRef} style={{ display: "none" }} />

              {/* Branded QR display */}
              {qrUrl ? (
                <div className="rounded-2xl overflow-hidden shadow-lg border border-border">
                  <img src={qrUrl} alt="KDF VMS QR Code" className="w-full max-w-xs" />
                </div>
              ) : (
                <div className="w-64 h-64 bg-muted/30 rounded-2xl flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <QrCode size={40} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">Generating QR code...</p>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2 justify-center w-full">
                <Button
                  onClick={downloadQr}
                  disabled={!qrGenerated}
                  className="flex items-center gap-2 text-white"
                  style={{ background: "var(--kdf-navy)" }}
                >
                  <Download size={15} />
                  Download PNG
                </Button>
                <Button
                  onClick={printQr}
                  disabled={!qrGenerated}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Shield size={15} />
                  Print
                </Button>
                <Button
                  onClick={generateQrCode}
                  variant="outline"
                  size="icon"
                  title="Regenerate"
                >
                  <RefreshCw size={14} />
                </Button>
              </div>

              {/* URL display */}
              <div className="w-full bg-muted/30 rounded-lg px-3 py-2 text-center">
                <p className="text-xs text-muted-foreground mb-1">Registration URL</p>
                <p className="text-xs font-mono text-foreground break-all">{registrationUrl}</p>
                <a
                  href={registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs mt-1 hover:underline"
                  style={{ color: "var(--kdf-crimson)" }}
                >
                  <ExternalLink size={11} />
                  Open registration form
                </a>
              </div>
            </CardContent>
          </Card>

          {/* Right column: instructions + stats */}
          <div className="space-y-4">
            {/* How to use */}
            <Card className="border-border shadow-sm" style={{ borderTop: "4px solid var(--kdf-gold)" }}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Smartphone size={16} style={{ color: "var(--kdf-gold)" }} />
                  How to Use
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { step: "1", title: "Print & Display", desc: "Download and print the QR code. Display it at the officer's desk, on notice boards, or share it digitally via email/WhatsApp." },
                  { step: "2", title: "Officer Scans Code", desc: "The officer points their phone camera at the QR code. The registration form opens instantly — no app download or login required." },
                  { step: "3", title: "Fill Visitor Details", desc: "The officer fills in visitor name, ID number, mobile, vehicle, purpose, expected date/time, and selects themselves from the officer list." },
                  { step: "4", title: "Gate is Notified", desc: "On submission, gate personnel receive an instant notification and the visitor appears in the Pending Arrivals list on the dashboard." },
                ].map(item => (
                  <div key={item.step} className="flex gap-3">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5"
                         style={{ background: "var(--kdf-navy)" }}>
                      {item.step}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Quick stats */}
            <Card className="border-border shadow-sm" style={{ borderTop: "4px solid var(--kdf-crimson)" }}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users size={16} style={{ color: "var(--kdf-crimson)" }} />
                  Registration Stats
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-muted/30 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">{pending.length}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Pending Arrivals</p>
                  </div>
                  <div className="bg-muted/30 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">{stats?.today ?? 0}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Visitors Today</p>
                  </div>
                  <div className="bg-muted/30 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">{stats?.checkedIn ?? 0}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Currently On-Site</p>
                  </div>
                  <div className="bg-muted/30 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">{stats?.total ?? 0}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Total All Time</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Security note */}
            <div className="flex gap-3 p-3 rounded-lg border"
                 style={{ background: "oklch(0.97 0.01 220)", borderColor: "var(--kdf-sky)" }}>
              <Shield size={16} className="flex-shrink-0 mt-0.5" style={{ color: "var(--kdf-navy)" }} />
              <div>
                <p className="text-xs font-semibold text-foreground">Security Notice</p>
                <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                  This QR code provides access to a public pre-registration form only. No classified information is accessible. All submissions are logged and gate personnel are notified in real time. Officers are identified by selecting their name from the system directory.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Pending arrivals from QR */}
        {pending.length > 0 && (
          <Card className="border-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <QrCode size={16} style={{ color: "var(--kdf-crimson)" }} />
                  Pending Pre-Registrations
                </span>
                <Badge variant="outline">{pending.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Visitor</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Officer</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Expected</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pending.map((pr: any) => (
                      <tr key={pr.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <p className="font-medium">{pr.visitorName}</p>
                          <p className="text-xs text-muted-foreground">{pr.visitorIdNumber ?? ""}</p>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          <p className="text-sm">{pr.officerRank ? `${pr.officerRank} ` : ""}{pr.officerName}</p>
                          <p className="text-xs text-muted-foreground">{pr.officerServiceNumber ?? ""}</p>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {new Date(pr.expectedDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                          {pr.expectedTimeFrom && ` · ${pr.expectedTimeFrom}`}
                        </td>
                        <td className="px-4 py-3">
                          <Badge className="text-xs bg-amber-100 text-amber-800">Pending</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

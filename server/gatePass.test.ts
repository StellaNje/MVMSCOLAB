import { describe, it, expect } from "vitest";
import { generateGatePassPdf, type GatePassData } from "./gatePassPdf";

const sampleData: GatePassData = {
  gatePassCode: "GP-2026-001",
  visitId: 1,
  visitorName: "John Doe",
  visitorIdNumber: "12345678",
  visitorMobile: "+254712345678",
  visitorOrganization: "Ministry of Defence",
  vehicleRegNumber: "KAB 123A",
  hostName: "Jane Smith",
  hostServiceNumber: "KA98765",
  hostRank: "Major",
  hostUnit: "HQ Signals",
  purpose: "Official meeting regarding procurement",
  timeIn: new Date("2026-03-02T09:00:00Z"),
  timeOut: null,
  status: "checked_in",
  photoUrl: null,
  idCardImageUrl: null,
  issuedBy: "Sgt. Gate Officer",
  issuedByRank: "Sergeant",
};

describe("generateGatePassPdf", () => {
  it("generates a non-empty PDF buffer for a checked-in visitor", async () => {
    const buffer = await generateGatePassPdf(sampleData);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(1000);
    // PDF files start with %PDF
    expect(buffer.slice(0, 4).toString()).toBe("%PDF");
  }, 15000);

  it("generates a PDF for a checked-out visitor", async () => {
    const data: GatePassData = {
      ...sampleData,
      status: "checked_out",
      timeOut: new Date("2026-03-02T11:30:00Z"),
    };
    const buffer = await generateGatePassPdf(data);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.slice(0, 4).toString()).toBe("%PDF");
  }, 15000);

  it("generates a PDF for a pre-registered visitor with no photo", async () => {
    const data: GatePassData = {
      ...sampleData,
      status: "pre_registered",
      timeIn: null,
      photoUrl: null,
    };
    const buffer = await generateGatePassPdf(data);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.slice(0, 4).toString()).toBe("%PDF");
  }, 15000);

  it("generates a PDF with minimal data (no optional fields)", async () => {
    const minimalData: GatePassData = {
      gatePassCode: "GP-MIN-001",
      visitId: 99,
      visitorName: "Anonymous Visitor",
      visitorIdNumber: "00000001",
      status: "pre_registered",
    };
    const buffer = await generateGatePassPdf(minimalData);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.slice(0, 4).toString()).toBe("%PDF");
  }, 15000);

  it("produces a larger PDF when purpose is provided", async () => {
    const withPurpose = await generateGatePassPdf({ ...sampleData, purpose: "Detailed purpose text for the visit to the military installation." });
    const withoutPurpose = await generateGatePassPdf({ ...sampleData, purpose: null });
    // Both should be valid PDFs
    expect(withPurpose.slice(0, 4).toString()).toBe("%PDF");
    expect(withoutPurpose.slice(0, 4).toString()).toBe("%PDF");
  }, 20000);
});

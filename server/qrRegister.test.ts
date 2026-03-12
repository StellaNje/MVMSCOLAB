import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock all db helpers used by qrRegister router
vi.mock("../server/db", async () => {
  const actual = await vi.importActual<typeof import("../server/db")>("../server/db");
  return {
    ...actual,
    getOfficersList: vi.fn().mockResolvedValue([
      { id: 1, name: "Col. James Mwangi", rank: "Colonel", serviceNumber: "KDF001", unit: "HQ" },
      { id: 2, name: "Maj. Sarah Otieno", rank: "Major", serviceNumber: "KDF002", unit: "Signals" },
    ]),
    createPreRegistration: vi.fn().mockResolvedValue({ id: 42 }),
    createNotification: vi.fn().mockResolvedValue({ id: 10 }),
    getGatePersonnel: vi.fn().mockResolvedValue([
      { id: 3, name: "Sgt. Peter Kamau" },
    ]),
    getUserById: vi.fn().mockResolvedValue({
      id: 1, name: "Col. James Mwangi", role: "officer",
      openId: "officer-1", email: "james@kdf.go.ke",
      loginMethod: "manus", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date(),
    }),
  };
});

function makePublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("qrRegister.officers (public)", () => {
  it("returns a list of officers without authentication", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.qrRegister.officers();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0]).toHaveProperty("name");
    expect(result[0]).toHaveProperty("rank");
    expect(result[0]).toHaveProperty("serviceNumber");
  });
});

describe("qrRegister.submit (public)", () => {
  it("creates a pre-registration and returns success", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.qrRegister.submit({
      visitorName: "John Kamau",
      visitorIdNumber: "12345678",
      visitorMobile: "0712345678",
      visitorOrganization: "Ministry of Defence",
      vehicleRegNumber: "KDA 123A",
      purpose: "Official meeting",
      expectedDate: new Date().toISOString().split("T")[0],
      expectedTimeFrom: "09:00",
      expectedTimeTo: "11:00",
      officerId: 1,
      notes: "Please escort to boardroom",
    });
    expect(result).toHaveProperty("success", true);
  });

  it("rejects submission with missing required fields", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.qrRegister.submit({
        visitorName: "",
        visitorIdNumber: "12345678",
        visitorMobile: "0712345678",
        purpose: "Meeting",
        expectedDate: new Date().toISOString().split("T")[0],
        officerId: 1,
      })
    ).rejects.toThrow();
  });

  it("rejects submission with invalid officerId (0)", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.qrRegister.submit({
        visitorName: "Jane Doe",
        visitorIdNumber: "87654321",
        visitorMobile: "0722334455",
        purpose: "Delivery",
        expectedDate: new Date().toISOString().split("T")[0],
        officerId: 0,
      })
    ).rejects.toThrow();
  });

  it("accepts optional fields as undefined", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.qrRegister.submit({
      visitorName: "Alice Njeri",
      visitorIdNumber: "11223344",
      visitorMobile: "0700112233",
      purpose: "Contract review",
      expectedDate: new Date().toISOString().split("T")[0],
      officerId: 2,
    });
    expect(result.success).toBe(true);
  });
});

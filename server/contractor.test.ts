import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock db module ──────────────────────────────────────────────────────────
vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    // Contractor mocks
    createContractor: vi.fn().mockResolvedValue({ id: 1 }),
    getAllContractors: vi.fn().mockResolvedValue([
      { id: 1, fullName: "John Doe", idNumber: "ID123456", company: "BuildCo Ltd", clearanceLevel: "confidential", status: "active", createdAt: new Date() },
    ]),
    getContractorById: vi.fn().mockResolvedValue({ id: 1, fullName: "John Doe", idNumber: "ID123456", company: "BuildCo Ltd", clearanceLevel: "confidential", status: "active" }),
    getContractorByIdNumber: vi.fn().mockResolvedValue({ id: 1, fullName: "John Doe", idNumber: "ID123456", company: "BuildCo Ltd", clearanceLevel: "confidential", status: "active" }),
    updateContractor: vi.fn().mockResolvedValue(undefined),
    searchContractors: vi.fn().mockResolvedValue([]),
    // Contract mocks
    createContract: vi.fn().mockResolvedValue({ id: 10 }),
    getContractsByContractorId: vi.fn().mockResolvedValue([]),
    getActiveContractByContractorId: vi.fn().mockResolvedValue({
      id: 10, contractorId: 1, status: "active",
      startDate: new Date("2026-01-01"), endDate: new Date("2026-12-31"),
      accessZones: JSON.stringify(["main_gate", "admin_block"]),
      clearanceRequired: "confidential",
      allowedDays: "Mon-Fri", allowedTimeFrom: "08:00", allowedTimeTo: "17:00",
    }),
    getContractById: vi.fn().mockResolvedValue({ id: 10, status: "pending_approval" }),
    updateContract: vi.fn().mockResolvedValue(undefined),
    getAllContracts: vi.fn().mockResolvedValue([]),
    getExpiringSoonContracts: vi.fn().mockResolvedValue([]),
    expireOverdueContracts: vi.fn().mockResolvedValue(undefined),
    // Contractor visits mocks
    createContractorVisit: vi.fn().mockResolvedValue({ id: 100 }),
    checkOutContractorVisit: vi.fn().mockResolvedValue(undefined),
    getContractorVisitsByContractorId: vi.fn().mockResolvedValue([]),
    getActiveContractorVisits: vi.fn().mockResolvedValue([]),
    getContractorVisitById: vi.fn().mockResolvedValue(null),
    // Audit log mock
    createAuditLog: vi.fn().mockResolvedValue(undefined),
    // Other required mocks
    getAllUsers: vi.fn().mockResolvedValue([]),
    getUserById: vi.fn().mockResolvedValue(null),
    updateUser: vi.fn().mockResolvedValue(undefined),
    getOfficers: vi.fn().mockResolvedValue([]),
    createVisitor: vi.fn().mockResolvedValue({ id: 1 }),
    getVisitorById: vi.fn().mockResolvedValue(null),
    getVisitorByIdNumber: vi.fn().mockResolvedValue(null),
    searchVisitors: vi.fn().mockResolvedValue([]),
    getAllVisitors: vi.fn().mockResolvedValue([]),
    updateVisitor: vi.fn().mockResolvedValue(undefined),
    createVisit: vi.fn().mockResolvedValue({ id: 1 }),
    getVisitById: vi.fn().mockResolvedValue(null),
    getVisitsByVisitorId: vi.fn().mockResolvedValue([]),
    getAllVisits: vi.fn().mockResolvedValue([]),
    getActiveVisits: vi.fn().mockResolvedValue([]),
    checkInVisit: vi.fn().mockResolvedValue(undefined),
    checkOutVisit: vi.fn().mockResolvedValue(undefined),
    updateVisitStatus: vi.fn().mockResolvedValue(undefined),
    getVisitsByDateRange: vi.fn().mockResolvedValue([]),
    getVisitStats: vi.fn().mockResolvedValue({ total: 0, active: 0, checkedOut: 0, denied: 0 }),
    createPreRegistration: vi.fn().mockResolvedValue({ id: 1 }),
    getPreRegistrationById: vi.fn().mockResolvedValue(null),
    getPreRegistrationsByOfficer: vi.fn().mockResolvedValue([]),
    getAllPreRegistrations: vi.fn().mockResolvedValue([]),
    getPendingPreRegistrations: vi.fn().mockResolvedValue([]),
    updatePreRegistration: vi.fn().mockResolvedValue(undefined),
    createNotification: vi.fn().mockResolvedValue({ id: 1 }),
    getNotificationsForUser: vi.fn().mockResolvedValue([]),
    markNotificationRead: vi.fn().mockResolvedValue(undefined),
    markAllNotificationsRead: vi.fn().mockResolvedValue(undefined),
    getUnreadCount: vi.fn().mockResolvedValue(0),
    getAuditLogs: vi.fn().mockResolvedValue([]),
    getDailyVisitorCounts: vi.fn().mockResolvedValue([]),
    getVisitorCountByStatus: vi.fn().mockResolvedValue([]),
    addToBlacklist: vi.fn().mockResolvedValue({ id: 1 }),
    removeFromBlacklist: vi.fn().mockResolvedValue(undefined),
    checkBlacklistByIdNumber: vi.fn().mockResolvedValue(null),
    checkBlacklistByName: vi.fn().mockResolvedValue([]),
    getAllBlacklistEntries: vi.fn().mockResolvedValue([]),
    getBlacklistById: vi.fn().mockResolvedValue(null),
    updateBlacklistEntry: vi.fn().mockResolvedValue(undefined),
    addBlacklistOverride: vi.fn().mockResolvedValue({ insertId: 1 }),
    getBlacklistOverrides: vi.fn().mockResolvedValue([]),
  };
});

// ─── Mock LLM and PDF ────────────────────────────────────────────────────────
vi.mock("./gatePassPdf", () => ({
  generateGatePassPdf: vi.fn().mockResolvedValue(Buffer.from("pdf")),
}));
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({ choices: [{ message: { content: '{"fullName":"John Doe","idNumber":"ID123456"}' } }] }),
}));

// ─── Test Contexts ────────────────────────────────────────────────────────────
function makeAdminCtx(): TrpcContext {
  return {
    user: { id: 1, openId: "admin-1", name: "Admin User", email: "admin@mil.ke", loginMethod: "manus", role: "admin", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as any,
    res: { clearCookie: vi.fn(), setHeader: vi.fn() } as any,
  };
}

function makeOfficerCtx(): TrpcContext {
  return {
    user: { id: 2, openId: "officer-1", name: "Capt. Smith", email: "smith@mil.ke", loginMethod: "manus", role: "officer" as any, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as any,
    res: { clearCookie: vi.fn(), setHeader: vi.fn() } as any,
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────
describe("contractors router", () => {
  it("lists all contractors", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractors.list({});
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0].fullName).toBe("John Doe");
  });

  it("creates a contractor profile", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractors.create({
      fullName: "Jane Smith",
      idNumber: "ID789012",
      company: "TechCorp Ltd",
      clearanceLevel: "confidential",
    });
    expect(result.success).toBe(true);
    expect(result.id).toBe(1);
  });

  it("looks up contractor by ID number and returns active contract", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractors.lookupByIdNumber({ idNumber: "ID123456" });
    expect(result.found).toBe(true);
    expect(result.contractor).not.toBeNull();
    expect(result.activeContract).not.toBeNull();
    expect(result.activeContract?.status).toBe("active");
  });

  it("returns not found for unknown ID number", async () => {
    const { getContractorByIdNumber } = await import("./db");
    vi.mocked(getContractorByIdNumber).mockResolvedValueOnce(null);
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractors.lookupByIdNumber({ idNumber: "UNKNOWN999" });
    expect(result.found).toBe(false);
    expect(result.contractor).toBeNull();
  });

  it("suspends a contractor (admin only)", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractors.suspend({ id: 1, reason: "Security breach investigation" });
    expect(result.success).toBe(true);
  });

  it("rejects suspension by non-admin", async () => {
    const caller = appRouter.createCaller(makeOfficerCtx());
    await expect(caller.contractors.suspend({ id: 1, reason: "Some reason here" })).rejects.toThrow();
  });

  it("reinstates a contractor (admin only)", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractors.reinstate({ id: 1 });
    expect(result.success).toBe(true);
  });
});

describe("contracts router", () => {
  it("creates a contract and auto-approves for admin", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contracts.create({
      contractorId: 1,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      accessZones: ["main_gate", "admin_block"],
      clearanceRequired: "confidential",
    });
    expect(result.success).toBe(true);
    expect(result.id).toBe(10);
  });

  it("creates a contract as pending_approval for officer", async () => {
    const caller = appRouter.createCaller(makeOfficerCtx());
    const result = await caller.contracts.create({
      contractorId: 1,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      accessZones: ["main_gate"],
      clearanceRequired: "unclassified",
    });
    expect(result.success).toBe(true);
  });

  it("approves a pending contract (admin only)", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contracts.approve({ id: 10 });
    expect(result.success).toBe(true);
  });

  it("rejects contract approval by non-admin", async () => {
    const caller = appRouter.createCaller(makeOfficerCtx());
    await expect(caller.contracts.approve({ id: 10 })).rejects.toThrow();
  });

  it("renews a contract with new end date (admin only)", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contracts.renew({ id: 10, newEndDate: "2027-12-31" });
    expect(result.success).toBe(true);
  });

  it("gets expiring soon contracts", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contracts.expiringSoon({ daysAhead: 7 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("contractorVisits router", () => {
  it("checks in a contractor", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractorVisits.checkIn({
      contractorId: 1,
      contractId: 10,
      vehicleRegNumber: "KDA 123A",
    });
    expect(result.success).toBe(true);
    expect(result.gatePassCode).toMatch(/^CP-/);
  });

  it("checks out a contractor visit", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractorVisits.checkOut({ visitId: 100 });
    expect(result.success).toBe(true);
  });

  it("lists active contractor visits", async () => {
    const caller = appRouter.createCaller(makeAdminCtx());
    const result = await caller.contractorVisits.active();
    expect(Array.isArray(result)).toBe(true);
  });
});

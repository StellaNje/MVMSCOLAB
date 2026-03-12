import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the database module
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
  checkBlacklistByIdNumber: vi.fn().mockResolvedValue(null),
  checkBlacklistByName: vi.fn().mockResolvedValue(null),
  getAllBlacklistEntries: vi.fn().mockResolvedValue([]),
  getBlacklistById: vi.fn().mockResolvedValue(null),
  addToBlacklist: vi.fn().mockResolvedValue({ id: 1 }),
  removeFromBlacklist: vi.fn().mockResolvedValue(undefined),
  addBlacklistOverride: vi.fn().mockResolvedValue({ id: 1 }),
  getBlacklistOverrides: vi.fn().mockResolvedValue([]),
  updateBlacklistEntry: vi.fn().mockResolvedValue(undefined),
  createAuditLog: vi.fn().mockResolvedValue(undefined),
  getAuditLogs: vi.fn().mockResolvedValue([]),
  // Other db functions used by routers
  getVisitorById: vi.fn().mockResolvedValue(null),
  getVisitById: vi.fn().mockResolvedValue(null),
  getActiveVisits: vi.fn().mockResolvedValue([]),
  getAllVisitors: vi.fn().mockResolvedValue([]),
  createVisitor: vi.fn().mockResolvedValue({ id: 1 }),
  updateVisitor: vi.fn().mockResolvedValue(undefined),
  createVisit: vi.fn().mockResolvedValue({ id: 1, gatePassCode: "GP-TEST" }),
  checkInVisit: vi.fn().mockResolvedValue(undefined),
  checkOutVisit: vi.fn().mockResolvedValue(undefined),
  denyVisit: vi.fn().mockResolvedValue(undefined),
  getVisitsByVisitorId: vi.fn().mockResolvedValue([]),
  getAllVisits: vi.fn().mockResolvedValue([]),
  getVisitStats: vi.fn().mockResolvedValue({}),
  createPreRegistration: vi.fn().mockResolvedValue({ id: 1 }),
  getPendingPreRegistrations: vi.fn().mockResolvedValue([]),
  getAllPreRegistrations: vi.fn().mockResolvedValue([]),
  updatePreRegistration: vi.fn().mockResolvedValue(undefined),
  cancelPreRegistration: vi.fn().mockResolvedValue(undefined),
  getAllUsers: vi.fn().mockResolvedValue([]),
  updateUserRole: vi.fn().mockResolvedValue(undefined),
  updateUserProfile: vi.fn().mockResolvedValue(undefined),
  getOfficers: vi.fn().mockResolvedValue([]),
  getNotifications: vi.fn().mockResolvedValue([]),
  createNotification: vi.fn().mockResolvedValue({ id: 1 }),
  markNotificationRead: vi.fn().mockResolvedValue(undefined),
  markAllNotificationsRead: vi.fn().mockResolvedValue(undefined),
  getUnreadNotificationCount: vi.fn().mockResolvedValue(0),
  getReportData: vi.fn().mockResolvedValue({}),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@military.go.ke",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createGatePersonnelContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "gate-user",
    email: "gate@military.go.ke",
    name: "Gate Officer",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("watchlist.check", () => {
  it("returns flagged:false when visitor is not on watchlist", async () => {
    const ctx = createGatePersonnelContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.watchlist.check({ idNumber: "ID123456" });
    expect(result).toMatchObject({ flagged: false });
  });

  it("returns flagged:true with entry when visitor is on watchlist", async () => {
    const { checkBlacklistByIdNumber } = await import("./db");
    vi.mocked(checkBlacklistByIdNumber).mockResolvedValueOnce({
      id: 1,
      fullName: "John Doe",
      idNumber: "ID123456",
      mobileNumber: null,
      organization: null,
      threatLevel: "high",
      reason: "Security threat",
      notes: null,
      active: true,
      addedById: 1,
      removedById: null,
      removalReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);

    const ctx = createGatePersonnelContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.watchlist.check({ idNumber: "ID123456" });
    expect(result.flagged).toBe(true);
    expect(result.entry).toBeDefined();
    expect(result.entry?.fullName).toBe("John Doe");
    expect(result.entry?.threatLevel).toBe("high");
  });
});

describe("watchlist.list", () => {
  it("returns list of blacklist entries for admin", async () => {
    const { getAllBlacklistEntries } = await import("./db");
    vi.mocked(getAllBlacklistEntries).mockResolvedValueOnce([
      {
        id: 1,
        fullName: "Flagged Person",
        idNumber: "FP001",
        mobileNumber: null,
        organization: "Unknown",
        threatLevel: "critical",
        reason: "Known threat",
        notes: null,
        active: true,
        addedById: 1,
        removedById: null,
        removalReason: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any,
    ]);

    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.watchlist.list({ includeInactive: false });
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThanOrEqual(0);
  });

  it("throws FORBIDDEN for non-admin users", async () => {
    const ctx = createGatePersonnelContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.watchlist.list({ includeInactive: false })).rejects.toThrow();
  });
});

describe("watchlist.add", () => {
  it("allows admin to add a new entry", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.watchlist.add({
      fullName: "Test Person",
      idNumber: "TP001",
      threatLevel: "medium",
      reason: "Test reason for listing",
    });
    expect(result).toMatchObject({ success: true });
  });

  it("throws FORBIDDEN for non-admin users", async () => {
    const ctx = createGatePersonnelContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.watchlist.add({
        fullName: "Test Person",
        idNumber: "TP001",
        threatLevel: "medium",
        reason: "Test reason",
      })
    ).rejects.toThrow();
  });
});

describe("watchlist.remove", () => {
  it("allows admin to remove an entry with justification", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.watchlist.remove({
      id: 1,
      removalReason: "Threat has been neutralised and cleared by security",
    });
    expect(result).toMatchObject({ success: true });
  });
});

describe("watchlist.override", () => {
  it("allows admin to log an override with justification", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.watchlist.override({
      blacklistId: 1,
      justification: "Authorised by commanding officer for official visit",
    });
    expect(result).toMatchObject({ success: true });
  });
});

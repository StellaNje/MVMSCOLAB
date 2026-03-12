/**
 * Tests for the push notification tRPC router (push.*)
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock DB helpers ──────────────────────────────────────────────────────────
vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    savePushSubscription: vi.fn().mockResolvedValue({ insertId: 1 }),
    deletePushSubscription: vi.fn().mockResolvedValue(undefined),
    getUserPushSubscriptions: vi.fn().mockResolvedValue([
      {
        id: 1,
        userId: 1,
        endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint",
        p256dh: "test-p256dh-key",
        auth: "test-auth-key",
        userAgent: "Mozilla/5.0 Test Browser",
        createdAt: new Date(),
      },
    ]),
    upsertUser: vi.fn(),
    getUserByOpenId: vi.fn(),
    getUserById: vi.fn().mockResolvedValue({
      id: 1,
      openId: "test-user",
      name: "Test User",
      email: "test@kdf.mil.ke",
      role: "gate_personnel",
      serviceNumber: "KDF001",
      rank: "Corporal",
      unit: "1st Battalion",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    }),
    createAuditLog: vi.fn().mockResolvedValue(undefined),
  };
});

// ─── Mock webPush module ──────────────────────────────────────────────────────
vi.mock("./webPush", () => ({
  sendPushToUser: vi.fn().mockResolvedValue(undefined),
  sendPushToRole: vi.fn().mockResolvedValue(undefined),
  sendPushNotification: vi.fn().mockResolvedValue(undefined),
}));

// ─── Test context factories ───────────────────────────────────────────────────
function makeContext(role: "admin" | "user" | "gate_personnel" | "officer" = "gate_personnel"): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user",
      name: "Test User",
      email: "test@kdf.mil.ke",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────
describe("push.vapidPublicKey", () => {
  it("returns the VAPID public key without authentication", async () => {
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.push.vapidPublicKey();
    // Should return a key (may be empty string in test env without VAPID_PUBLIC_KEY set)
    expect(result).toHaveProperty("key");
    expect(typeof result.key).toBe("string");
  });
});

describe("push.subscribe", () => {
  it("saves a push subscription for authenticated users", async () => {
    const caller = appRouter.createCaller(makeContext("gate_personnel"));
    const result = await caller.push.subscribe({
      endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint",
      p256dh: "test-p256dh-key",
      auth: "test-auth-key",
      userAgent: "Mozilla/5.0 Test Browser",
    });
    expect(result).toEqual({ success: true });
  });

  it("rejects unauthenticated subscription requests", async () => {
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    await expect(caller.push.subscribe({
      endpoint: "https://fcm.googleapis.com/fcm/send/test",
      p256dh: "key",
      auth: "auth",
    })).rejects.toThrow();
  });
});

describe("push.unsubscribe", () => {
  it("removes a push subscription for authenticated users", async () => {
    const caller = appRouter.createCaller(makeContext("gate_personnel"));
    const result = await caller.push.unsubscribe({
      endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint",
    });
    expect(result).toEqual({ success: true });
  });
});

describe("push.test", () => {
  it("sends a test push notification to the authenticated user", async () => {
    const caller = appRouter.createCaller(makeContext("admin"));
    const result = await caller.push.test();
    expect(result).toEqual({ success: true });
  });
});

describe("push.list", () => {
  it("returns the list of push subscriptions for the current user", async () => {
    const caller = appRouter.createCaller(makeContext("gate_personnel"));
    const result = await caller.push.list();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0]).toHaveProperty("endpoint");
  });
});

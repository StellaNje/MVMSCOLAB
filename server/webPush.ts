/**
 * Web Push helper — sends push notifications to subscribed devices.
 * Uses VAPID keys from environment variables (set via webdev_request_secrets).
 */
import webpush from "web-push";
import { getDb } from "./db";
import { pushSubscriptions } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

// Initialise VAPID details once
const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY ?? "";
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY ?? "";
const VAPID_EMAIL = "mailto:kdf-vms@kdf.go.ke";

let vapidInitialised = false;

function ensureVapid() {
  if (vapidInitialised) return;
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    console.warn("[WebPush] VAPID keys not configured — push notifications disabled.");
    return;
  }
  webpush.setVapidDetails(VAPID_EMAIL, VAPID_PUBLIC, VAPID_PRIVATE);
  vapidInitialised = true;
}

export interface PushPayload {
  title: string;
  body: string;
  tag?: string;
  url?: string;
  requireInteraction?: boolean;
  actions?: Array<{ action: string; title: string }>;
}

/**
 * Send a push notification to all active subscriptions for a given user.
 */
export async function sendPushToUser(userId: number, payload: PushPayload): Promise<void> {
  ensureVapid();
  if (!vapidInitialised) return;

  const db = await getDb();
  if (!db) return;

  const subs = await db
    .select()
    .from(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.active, true)));

  if (subs.length === 0) return;

  const data = JSON.stringify({
    title: payload.title,
    body: payload.body,
    tag: payload.tag ?? "kdf-vms",
    data: { url: payload.url ?? "/notifications" },
    requireInteraction: payload.requireInteraction ?? false,
    actions: payload.actions ?? [],
  });

  const results = await Promise.allSettled(
    subs.map(sub =>
      webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        data,
        { TTL: 86400 } // 24 hours TTL
      )
    )
  );

  // Deactivate subscriptions that returned 410 Gone (unsubscribed)
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    if (result.status === "rejected") {
      const err = result.reason as { statusCode?: number };
      if (err?.statusCode === 410 || err?.statusCode === 404) {
        await db
          .update(pushSubscriptions)
          .set({ active: false })
          .where(eq(pushSubscriptions.id, subs[i].id));
        console.log(`[WebPush] Deactivated stale subscription id=${subs[i].id}`);
      } else {
        console.warn("[WebPush] Failed to send push:", err);
      }
    }
  }
}

/**
 * Send a push notification to all users with a given role.
 */
export async function sendPushToRole(
  role: "admin" | "officer" | "gate_personnel",
  payload: PushPayload
): Promise<void> {
  ensureVapid();
  if (!vapidInitialised) return;

  const db = await getDb();
  if (!db) return;

  // Get all active subscriptions (we'll filter by role via join)
  const { users } = await import("../drizzle/schema");
  const subs = await db
    .select({ sub: pushSubscriptions })
    .from(pushSubscriptions)
    .innerJoin(users, eq(pushSubscriptions.userId, users.id))
    .where(and(eq(pushSubscriptions.active, true), eq(users.role, role)));

  if (subs.length === 0) return;

  const data = JSON.stringify({
    title: payload.title,
    body: payload.body,
    tag: payload.tag ?? "kdf-vms",
    data: { url: payload.url ?? "/notifications" },
    requireInteraction: payload.requireInteraction ?? false,
  });

  await Promise.allSettled(
    subs.map(({ sub }) =>
      webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        data,
        { TTL: 86400 }
      )
    )
  );
}

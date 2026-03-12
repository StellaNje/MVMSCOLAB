import { and, desc, eq, gte, like, lte, or, sql, lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  InsertVisitor,
  InsertVisit,
  InsertPreRegistration,
  InsertNotification,
  InsertAuditLog,
  InsertBlacklist,
  InsertBlacklistOverride,
  InsertContractor,
  InsertContract,
  InsertContractorVisit,
  auditLogs,
  notifications,
  preRegistrations,
  users,
  visitors,
  visits,
  blacklist,
  blacklistOverrides,
  contractors,
  contracts,
  contractorVisits,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    for (const field of textFields) {
      const value = user[field];
      if (value === undefined) continue;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    }
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0];
}

export async function updateUser(id: number, data: Partial<InsertUser>) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set(data).where(eq(users.id, id));
}

export async function getOfficers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).where(
    or(eq(users.role, "officer"), eq(users.role, "admin"))
  ).orderBy(users.name);
}

// ─── Visitors ─────────────────────────────────────────────────────────────────
export async function createVisitor(data: InsertVisitor) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(visitors).values(data);
  return result[0];
}

export async function getVisitorById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(visitors).where(eq(visitors.id, id)).limit(1);
  return result[0];
}

export async function getVisitorByIdNumber(idNumber: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(visitors).where(eq(visitors.idNumber, idNumber)).limit(1);
  return result[0];
}

export async function searchVisitors(query: string) {
  const db = await getDb();
  if (!db) return [];
  const q = `%${query}%`;
  return db.select().from(visitors).where(
    or(like(visitors.fullName, q), like(visitors.idNumber, q), like(visitors.mobileNumber, q), like(visitors.vehicleRegNumber, q))
  ).orderBy(desc(visitors.createdAt)).limit(50);
}

export async function getAllVisitors(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(visitors).orderBy(desc(visitors.createdAt)).limit(limit).offset(offset);
}

export async function updateVisitor(id: number, data: Partial<InsertVisitor>) {
  const db = await getDb();
  if (!db) return;
  await db.update(visitors).set(data).where(eq(visitors.id, id));
}

// ─── Visits ───────────────────────────────────────────────────────────────────
export async function createVisit(data: InsertVisit) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Generate gate pass code
  const gatePassCode = `GP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  const result = await db.insert(visits).values({ ...data, gatePassCode });
  return { insertId: result[0], gatePassCode };
}

export async function getVisitById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(visits).where(eq(visits.id, id)).limit(1);
  return result[0];
}

export async function getVisitsByVisitorId(visitorId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(visits).where(eq(visits.visitorId, visitorId)).orderBy(desc(visits.createdAt));
}

export async function getAllVisits(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    visit: visits,
    visitor: visitors,
  }).from(visits)
    .leftJoin(visitors, eq(visits.visitorId, visitors.id))
    .orderBy(desc(visits.createdAt))
    .limit(limit).offset(offset);
}

export async function getActiveVisits() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    visit: visits,
    visitor: visitors,
  }).from(visits)
    .leftJoin(visitors, eq(visits.visitorId, visitors.id))
    .where(eq(visits.status, "checked_in"))
    .orderBy(desc(visits.timeIn));
}

export async function checkInVisit(visitId: number, processedById: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(visits).set({ status: "checked_in", timeIn: new Date(), processedById }).where(eq(visits.id, visitId));
}

export async function checkOutVisit(visitId: number, processedById: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(visits).set({ status: "checked_out", timeOut: new Date(), processedById }).where(eq(visits.id, visitId));
}

export async function updateVisitStatus(visitId: number, status: Visit["status"]) {
  const db = await getDb();
  if (!db) return;
  await db.update(visits).set({ status }).where(eq(visits.id, visitId));
}

export async function getVisitsByDateRange(from: Date, to: Date) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    visit: visits,
    visitor: visitors,
  }).from(visits)
    .leftJoin(visitors, eq(visits.visitorId, visitors.id))
    .where(and(gte(visits.createdAt, from), lte(visits.createdAt, to)))
    .orderBy(desc(visits.createdAt));
}

export async function getVisitStats() {
  const db = await getDb();
  if (!db) return { total: 0, checkedIn: 0, checkedOut: 0, preRegistered: 0, today: 0 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [total, checkedIn, checkedOut, preRegistered, todayCount] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(visits),
    db.select({ count: sql<number>`count(*)` }).from(visits).where(eq(visits.status, "checked_in")),
    db.select({ count: sql<number>`count(*)` }).from(visits).where(eq(visits.status, "checked_out")),
    db.select({ count: sql<number>`count(*)` }).from(visits).where(eq(visits.status, "pre_registered")),
    db.select({ count: sql<number>`count(*)` }).from(visits).where(gte(visits.createdAt, today)),
  ]);
  return {
    total: Number(total[0]?.count ?? 0),
    checkedIn: Number(checkedIn[0]?.count ?? 0),
    checkedOut: Number(checkedOut[0]?.count ?? 0),
    preRegistered: Number(preRegistered[0]?.count ?? 0),
    today: Number(todayCount[0]?.count ?? 0),
  };
}

// ─── Pre-Registrations ────────────────────────────────────────────────────────
export async function createPreRegistration(data: InsertPreRegistration) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(preRegistrations).values(data);
  return result[0];
}

export async function getPreRegistrationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(preRegistrations).where(eq(preRegistrations.id, id)).limit(1);
  return result[0];
}

export async function getPreRegistrationsByOfficer(officerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(preRegistrations).where(eq(preRegistrations.officerId, officerId)).orderBy(desc(preRegistrations.createdAt));
}

export async function getAllPreRegistrations(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(preRegistrations).orderBy(desc(preRegistrations.createdAt)).limit(limit);
}

export async function getPendingPreRegistrations() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(preRegistrations).where(
    or(eq(preRegistrations.status, "pending"), eq(preRegistrations.status, "notified"))
  ).orderBy(preRegistrations.expectedDate);
}

export async function updatePreRegistration(id: number, data: Partial<InsertPreRegistration>) {
  const db = await getDb();
  if (!db) return;
  await db.update(preRegistrations).set(data).where(eq(preRegistrations.id, id));
}

// ─── Notifications ────────────────────────────────────────────────────────────
export async function createNotification(data: InsertNotification) {
  const db = await getDb();
  if (!db) return;
  await db.insert(notifications).values(data);
}

export async function getNotificationsForUser(userId: number, role: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(notifications).where(
    or(
      eq(notifications.recipientId, userId),
      eq(notifications.recipientRole, role as any)
    )
  ).orderBy(desc(notifications.createdAt)).limit(50);
}

export async function markNotificationRead(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(notifications).set({ read: true }).where(eq(notifications.id, id));
}

export async function markAllNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(notifications).set({ read: true }).where(eq(notifications.recipientId, userId));
}

export async function getUnreadCount(userId: number, role: string) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ count: sql<number>`count(*)` }).from(notifications).where(
    and(
      or(eq(notifications.recipientId, userId), eq(notifications.recipientRole, role as any)),
      eq(notifications.read, false)
    )
  );
  return Number(result[0]?.count ?? 0);
}

// ─── Audit Log ────────────────────────────────────────────────────────────────
export async function createAuditLog(data: InsertAuditLog) {
  const db = await getDb();
  if (!db) return;
  await db.insert(auditLogs).values(data);
}

export async function getAuditLogs(limit = 200) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);
}

// ─── Reports ──────────────────────────────────────────────────────────────────
export async function getDailyVisitorCounts(days = 30) {
  const db = await getDb();
  if (!db) return [];
  const from = new Date();
  from.setDate(from.getDate() - days);
  const result = await db.select({
    date: sql<string>`DATE(${visits.createdAt})`,
    count: sql<number>`count(*)`,
  }).from(visits)
    .where(gte(visits.createdAt, from))
    .groupBy(sql`DATE(${visits.createdAt})`)
    .orderBy(sql`DATE(${visits.createdAt})`);
  return result;
}

export async function getVisitorCountByStatus() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.select({
    status: visits.status,
    count: sql<number>`count(*)`,
  }).from(visits).groupBy(visits.status);
  return result;
}

// Type alias for visit status
type Visit = typeof visits.$inferSelect;

// ─── Blacklist / Watchlist ────────────────────────────────────────────────────────────────
export async function addToBlacklist(data: InsertBlacklist) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(blacklist).values(data);
  // Also flag the visitor record if linked
  if (data.visitorId) {
    await db.update(visitors).set({ flagged: true, flagReason: data.reason }).where(eq(visitors.id, data.visitorId));
  }
  // Also flag by idNumber across all visitor records
  await db.update(visitors).set({ flagged: true, flagReason: data.reason }).where(eq(visitors.idNumber, data.idNumber));
  return { insertId: (result as any)[0]?.insertId ?? 0 };
}

export async function removeFromBlacklist(id: number, removedById: number, removedByName: string, removalReason: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const entry = await db.select().from(blacklist).where(eq(blacklist.id, id)).limit(1);
  if (!entry[0]) return;
  await db.update(blacklist).set({
    active: false,
    removedById,
    removedByName,
    removedAt: new Date(),
    removalReason,
  }).where(eq(blacklist.id, id));
  // Check if any other active blacklist entries exist for this idNumber
  const remaining = await db.select().from(blacklist)
    .where(and(eq(blacklist.idNumber, entry[0].idNumber), eq(blacklist.active, true)));
  if (remaining.length === 0) {
    // Unflag visitor records
    await db.update(visitors).set({ flagged: false, flagReason: null }).where(eq(visitors.idNumber, entry[0].idNumber));
  }
}

export async function checkBlacklistByIdNumber(idNumber: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(blacklist)
    .where(and(eq(blacklist.idNumber, idNumber), eq(blacklist.active, true)))
    .limit(1);
  return result[0] ?? null;
}

export async function checkBlacklistByName(fullName: string) {
  const db = await getDb();
  if (!db) return [];
  const result = await db.select().from(blacklist)
    .where(and(like(blacklist.fullName, `%${fullName}%`), eq(blacklist.active, true)))
    .limit(5);
  return result;
}

export async function getAllBlacklistEntries(includeInactive = false) {
  const db = await getDb();
  if (!db) return [];
  if (includeInactive) {
    return db.select().from(blacklist).orderBy(desc(blacklist.createdAt));
  }
  return db.select().from(blacklist).where(eq(blacklist.active, true)).orderBy(desc(blacklist.createdAt));
}

export async function getBlacklistById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(blacklist).where(eq(blacklist.id, id)).limit(1);
  return result[0] ?? null;
}

export async function updateBlacklistEntry(id: number, data: Partial<InsertBlacklist>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(blacklist).set(data).where(eq(blacklist.id, id));
}

export async function addBlacklistOverride(data: InsertBlacklistOverride) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Increment override count on blacklist entry
  await db.update(blacklist).set({ overrideCount: sql`${blacklist.overrideCount} + 1` }).where(eq(blacklist.id, data.blacklistId));
  const result = await db.insert(blacklistOverrides).values(data);
  return { insertId: (result as any)[0]?.insertId ?? 0 };
}

export async function getBlacklistOverrides(blacklistId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(blacklistOverrides).where(eq(blacklistOverrides.blacklistId, blacklistId)).orderBy(desc(blacklistOverrides.createdAt));
}

// ─── Contractor Helpers ───────────────────────────────────────────────────────

export async function createContractor(data: InsertContractor) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(contractors).values(data);
  return { id: (result as any)[0]?.insertId ?? 0 };
}

export async function getAllContractors(status?: string) {
  const db = await getDb();
  if (!db) return [];
  if (status) {
    return db.select().from(contractors).where(eq(contractors.status, status as any)).orderBy(desc(contractors.createdAt));
  }
  return db.select().from(contractors).orderBy(desc(contractors.createdAt));
}

export async function getContractorById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(contractors).where(eq(contractors.id, id)).limit(1);
  return result[0] ?? null;
}

export async function getContractorByIdNumber(idNumber: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(contractors).where(eq(contractors.idNumber, idNumber)).limit(1);
  return result[0] ?? null;
}

export async function updateContractor(id: number, data: Partial<InsertContractor>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contractors).set({ ...data, updatedAt: new Date() }).where(eq(contractors.id, id));
}

export async function searchContractors(query: string) {
  const db = await getDb();
  if (!db) return [];
  const q = `%${query}%`;
  return db.select().from(contractors).where(
    or(like(contractors.fullName, q), like(contractors.idNumber, q), like(contractors.company, q), like(contractors.mobileNumber, q))
  ).orderBy(desc(contractors.createdAt)).limit(50);
}

// ─── Contract Helpers ─────────────────────────────────────────────────────────

export async function createContract(data: InsertContract) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(contracts).values(data);
  return { id: (result as any)[0]?.insertId ?? 0 };
}

export async function getContractsByContractorId(contractorId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contracts).where(eq(contracts.contractorId, contractorId)).orderBy(desc(contracts.createdAt));
}

export async function getActiveContractByContractorId(contractorId: number) {
  const db = await getDb();
  if (!db) return null;
  const now = new Date();
  const result = await db.select().from(contracts).where(
    and(
      eq(contracts.contractorId, contractorId),
      eq(contracts.status, "active"),
      lte(contracts.startDate, now),
      gte(contracts.endDate, now)
    )
  ).limit(1);
  return result[0] ?? null;
}

export async function getContractById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(contracts).where(eq(contracts.id, id)).limit(1);
  return result[0] ?? null;
}

export async function updateContract(id: number, data: Partial<InsertContract>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contracts).set({ ...data, updatedAt: new Date() }).where(eq(contracts.id, id));
}

export async function getAllContracts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contracts).orderBy(desc(contracts.createdAt));
}

export async function getExpiringSoonContracts(daysAhead: number) {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  const future = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
  return db.select().from(contracts).where(
    and(
      eq(contracts.status, "active"),
      gte(contracts.endDate, now),
      lte(contracts.endDate, future)
    )
  ).orderBy(contracts.endDate);
}

export async function expireOverdueContracts() {
  const db = await getDb();
  if (!db) return;
  const now = new Date();
  await db.update(contracts).set({ status: "expired", updatedAt: new Date() }).where(
    and(eq(contracts.status, "active"), lt(contracts.endDate, now))
  );
}

// ─── Contractor Visit Helpers ─────────────────────────────────────────────────

export async function createContractorVisit(data: InsertContractorVisit) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(contractorVisits).values(data);
  return { id: (result as any)[0]?.insertId ?? 0 };
}

export async function checkOutContractorVisit(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contractorVisits).set({ status: "checked_out", timeOut: new Date(), updatedAt: new Date() }).where(eq(contractorVisits.id, id));
}

export async function getContractorVisitsByContractorId(contractorId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contractorVisits).where(eq(contractorVisits.contractorId, contractorId)).orderBy(desc(contractorVisits.createdAt)).limit(100);
}

export async function getActiveContractorVisits() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contractorVisits).where(eq(contractorVisits.status, "checked_in")).orderBy(desc(contractorVisits.createdAt));
}

export async function getContractorVisitById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(contractorVisits).where(eq(contractorVisits.id, id)).limit(1);
  return result[0] ?? null;
}

export async function getContractorStats() {
  const db = await getDb();
  if (!db) return { total: 0, onSite: 0, activeContracts: 0, expiringSoon: 0, todayVisits: 0 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const sevenDaysFromNow = new Date();
  sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
  const [total, onSite, activeContracts, expiringSoon, todayVisits] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(contractors),
    db.select({ count: sql<number>`count(*)` }).from(contractorVisits).where(eq(contractorVisits.status, "checked_in")),
    db.select({ count: sql<number>`count(*)` }).from(contracts).where(eq(contracts.status, "active")),
    db.select({ count: sql<number>`count(*)` }).from(contracts).where(
      and(eq(contracts.status, "active"), lte(contracts.endDate, sevenDaysFromNow), gte(contracts.endDate, new Date()))
    ),
    db.select({ count: sql<number>`count(*)` }).from(contractorVisits).where(gte(contractorVisits.createdAt, today)),
  ]);
  return {
    total: Number(total[0]?.count ?? 0),
    onSite: Number(onSite[0]?.count ?? 0),
    activeContracts: Number(activeContracts[0]?.count ?? 0),
    expiringSoon: Number(expiringSoon[0]?.count ?? 0),
    todayVisits: Number(todayVisits[0]?.count ?? 0),
  };
}

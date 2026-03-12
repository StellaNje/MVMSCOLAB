// ─── MVMS Database Schema (PostgreSQL via Drizzle ORM) ────────────────────────
// Migrated from MySQL → PostgreSQL for RLS, JSONB, and TimescaleDB support.

import {
    pgTable,
    pgEnum,
    serial,
    integer,
    text,
    varchar,
    boolean,
    timestamp,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum("user_role", [
    "admin",
    "officer",
    "gate_personnel",
]);

export const accountStatusEnum = pgEnum("account_status", [
    "pending",
    "active",
    "suspended",
    "denied",
]);

export const visitStatusEnum = pgEnum("visit_status", [
    "pre_registered",
    "approved",
    "checked_in",
    "checked_out",
    "denied",
    "cancelled",
]);

export const visitorTypeEnum = pgEnum("visitor_type", [
    "family",
    "personal",
    "official",
    "contractor",
    "delivery",
    "vip",
    "medical",
]);

export const preRegStatusEnum = pgEnum("pre_reg_status", [
    "pending",
    "notified",
    "arrived",
    "expired",
    "cancelled",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
    "pre_registration",
    "visitor_arrived",
    "visitor_denied",
    "system_alert",
    "check_in",
    "check_out",
]);

export const threatLevelEnum = pgEnum("threat_level", [
    "low",
    "medium",
    "high",
    "critical",
]);

export const clearanceLevelEnum = pgEnum("clearance_level", [
    "unclassified",
    "confidential",
    "secret",
    "top_secret",
]);

export const contractorStatusEnum = pgEnum("contractor_status", [
    "active",
    "suspended",
    "blacklisted",
    "inactive",
]);

export const contractStatusEnum = pgEnum("contract_status", [
    "pending_approval",
    "active",
    "expired",
    "suspended",
    "cancelled",
]);

export const contractorVisitStatusEnum = pgEnum("contractor_visit_status", [
    "checked_in",
    "checked_out",
    "denied",
]);

// ─── Users (Military Personnel) ───────────────────────────────────────────────

export const users = pgTable("users", {
    id: serial("id").primaryKey(),
    // Auth fields
    serviceNumber: varchar("service_number", { length: 64 }).unique(),
    passwordHash: text("password_hash"),
    name: text("name"),
    email: varchar("email", { length: 320 }),
    role: userRoleEnum("role").default("officer").notNull(),
    // Military-specific fields
    rank: varchar("rank", { length: 64 }),
    unit: varchar("unit", { length: 128 }),
    phone: varchar("phone", { length: 32 }),
    // Status and Activation
    active: boolean("active").default(true).notNull(), // Legacy field, keeping for backward compatibility if needed, or we can rely on status.
    status: accountStatusEnum("status").default("pending").notNull(),
    activationToken: varchar("activation_token", { length: 128 }),
    activationTokenExpiresAt: timestamp("activation_token_expires_at", { withTimezone: true }),
    activationAudit: text("activation_audit"), // storing JSON as text since we might not need strict JSONB queries, or we can import jsonb
    createdByAdmin: boolean("created_by_admin").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    lastSignedIn: timestamp("last_signed_in", { withTimezone: true }),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Visitors ─────────────────────────────────────────────────────────────────

export const visitors = pgTable("visitors", {
    id: serial("id").primaryKey(),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    idNumber: varchar("id_number", { length: 64 }).notNull(),
    vehicleRegNumber: varchar("vehicle_reg_number", { length: 32 }),
    mobileNumber: varchar("mobile_number", { length: 32 }),
    email: varchar("email", { length: 320 }),
    organization: varchar("organization", { length: 255 }),
    idCardImageUrl: text("id_card_image_url"),
    photoUrl: text("photo_url"),
    // Blacklist / watchlist flag
    flagged: boolean("flagged").default(false).notNull(),
    flagReason: text("flag_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Visitor = typeof visitors.$inferSelect;
export type InsertVisitor = typeof visitors.$inferInsert;

// ─── Visits ───────────────────────────────────────────────────────────────────

export const visits = pgTable("visits", {
    id: serial("id").primaryKey(),
    visitorId: integer("visitor_id").notNull().references(() => visitors.id),
    visitorType: visitorTypeEnum("visitor_type").default("personal"),
    // Host officer details (denormalized for audit trail integrity)
    hostId: integer("host_id").references(() => users.id),
    hostName: varchar("host_name", { length: 255 }),
    hostServiceNumber: varchar("host_service_number", { length: 64 }),
    hostRank: varchar("host_rank", { length: 64 }),
    hostUnit: varchar("host_unit", { length: 128 }),
    // Visit metadata
    purpose: text("purpose"),
    vehicleRegNumber: varchar("vehicle_reg_number", { length: 32 }),
    timeIn: timestamp("time_in", { withTimezone: true }),
    timeOut: timestamp("time_out", { withTimezone: true }),
    status: visitStatusEnum("status").default("pre_registered").notNull(),
    // Gate pass
    gatePassCode: varchar("gate_pass_code", { length: 32 }),
    // Pre-registration reference
    preRegistrationId: integer("pre_registration_id"),
    // Gate personnel who processed
    processedById: integer("processed_by_id").references(() => users.id),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Visit = typeof visits.$inferSelect;
export type InsertVisit = typeof visits.$inferInsert;

// ─── Pre-Registrations ────────────────────────────────────────────────────────

export const preRegistrations = pgTable("pre_registrations", {
    id: serial("id").primaryKey(),
    // Officer who pre-registered
    officerId: integer("officer_id").notNull().references(() => users.id),
    officerName: varchar("officer_name", { length: 255 }),
    officerServiceNumber: varchar("officer_service_number", { length: 64 }),
    officerRank: varchar("officer_rank", { length: 64 }),
    // Expected visitor info
    visitorName: varchar("visitor_name", { length: 255 }).notNull(),
    visitorIdNumber: varchar("visitor_id_number", { length: 64 }),
    visitorMobile: varchar("visitor_mobile", { length: 32 }),
    visitorOrganization: varchar("visitor_organization", { length: 255 }),
    vehicleRegNumber: varchar("vehicle_reg_number", { length: 32 }),
    purpose: text("purpose"),
    // Scheduled window
    expectedDate: timestamp("expected_date", { withTimezone: true }).notNull(),
    expectedTimeFrom: varchar("expected_time_from", { length: 8 }),
    expectedTimeTo: varchar("expected_time_to", { length: 8 }),
    // Status
    status: preRegStatusEnum("status").default("pending").notNull(),
    // Linked visit once arrived
    visitId: integer("visit_id"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type PreRegistration = typeof preRegistrations.$inferSelect;
export type InsertPreRegistration = typeof preRegistrations.$inferInsert;

// ─── Notifications ────────────────────────────────────────────────────────────

export const notifications = pgTable("notifications", {
    id: serial("id").primaryKey(),
    recipientId: integer("recipient_id").references(() => users.id),
    recipientRole: userRoleEnum("recipient_role"),
    type: notificationTypeEnum("type").notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    message: text("message").notNull(),
    relatedVisitId: integer("related_visit_id"),
    relatedPreRegId: integer("related_pre_reg_id"),
    read: boolean("read").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// ─── Audit Log (APPEND-ONLY) ─────────────────────────────────────────────────

export const auditLogs = pgTable("audit_logs", {
    id: serial("id").primaryKey(),
    userId: integer("user_id"),
    userName: varchar("user_name", { length: 255 }),
    action: varchar("action", { length: 128 }).notNull(),
    entityType: varchar("entity_type", { length: 64 }),
    entityId: integer("entity_id"),
    details: text("details"),
    ipAddress: varchar("ip_address", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

// ─── Blacklist / Watchlist ────────────────────────────────────────────────────

export const blacklist = pgTable("blacklist", {
    id: serial("id").primaryKey(),
    visitorId: integer("visitor_id").references(() => visitors.id),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    idNumber: varchar("id_number", { length: 64 }).notNull(),
    mobileNumber: varchar("mobile_number", { length: 32 }),
    organization: varchar("organization", { length: 255 }),
    threatLevel: threatLevelEnum("threat_level").default("medium").notNull(),
    reason: text("reason").notNull(),
    notes: text("notes"),
    active: boolean("active").default(true).notNull(),
    // Who added / removed
    addedById: integer("added_by_id").references(() => users.id),
    addedByName: varchar("added_by_name", { length: 255 }),
    removedById: integer("removed_by_id").references(() => users.id),
    removedByName: varchar("removed_by_name", { length: 255 }),
    removedAt: timestamp("removed_at", { withTimezone: true }),
    removalReason: text("removal_reason"),
    overrideCount: integer("override_count").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type BlacklistEntry = typeof blacklist.$inferSelect;
export type InsertBlacklistEntry = typeof blacklist.$inferInsert;

// ─── Blacklist Override Log ───────────────────────────────────────────────────

export const blacklistOverrides = pgTable("blacklist_overrides", {
    id: serial("id").primaryKey(),
    blacklistId: integer("blacklist_id").notNull().references(() => blacklist.id),
    visitId: integer("visit_id"),
    approvedById: integer("approved_by_id").notNull().references(() => users.id),
    approvedByName: varchar("approved_by_name", { length: 255 }),
    justification: text("justification").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type BlacklistOverride = typeof blacklistOverrides.$inferSelect;
export type InsertBlacklistOverride = typeof blacklistOverrides.$inferInsert;

// ─── Contractors ─────────────────────────────────────────────────────────────

export const contractors = pgTable("contractors", {
    id: serial("id").primaryKey(),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    idNumber: varchar("id_number", { length: 64 }).notNull(),
    mobileNumber: varchar("mobile_number", { length: 32 }),
    email: varchar("email", { length: 320 }),
    photoUrl: text("photo_url"),
    idCardImageUrl: text("id_card_image_url"),
    company: varchar("company", { length: 255 }).notNull(),
    jobTitle: varchar("job_title", { length: 128 }),
    companyAddress: text("company_address"),
    companyPhone: varchar("company_phone", { length: 32 }),
    clearanceLevel: clearanceLevelEnum("clearance_level").default("unclassified").notNull(),
    status: contractorStatusEnum("status").default("active").notNull(),
    suspensionReason: text("suspension_reason"),
    registeredById: integer("registered_by_id").references(() => users.id),
    registeredByName: varchar("registered_by_name", { length: 255 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Contractor = typeof contractors.$inferSelect;
export type InsertContractor = typeof contractors.$inferInsert;

// ─── Contracts ───────────────────────────────────────────────────────────────

export const contracts = pgTable("contracts", {
    id: serial("id").primaryKey(),
    contractorId: integer("contractor_id").notNull().references(() => contractors.id),
    contractNumber: varchar("contract_number", { length: 64 }),
    description: text("description"),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    endDate: timestamp("end_date", { withTimezone: true }).notNull(),
    accessZones: text("access_zones").notNull(), // JSON array
    clearanceRequired: clearanceLevelEnum("clearance_required").default("unclassified").notNull(),
    allowedDays: varchar("allowed_days", { length: 32 }).default("Mon-Fri"),
    allowedTimeFrom: varchar("allowed_time_from", { length: 8 }).default("08:00"),
    allowedTimeTo: varchar("allowed_time_to", { length: 8 }).default("17:00"),
    hostId: integer("host_id").references(() => users.id),
    hostName: varchar("host_name", { length: 255 }),
    hostServiceNumber: varchar("host_service_number", { length: 64 }),
    hostRank: varchar("host_rank", { length: 64 }),
    hostUnit: varchar("host_unit", { length: 128 }),
    status: contractStatusEnum("status").default("pending_approval").notNull(),
    approvedById: integer("approved_by_id").references(() => users.id),
    approvedByName: varchar("approved_by_name", { length: 255 }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    notified7Days: boolean("notified_7_days").default(false).notNull(),
    notified1Day: boolean("notified_1_day").default(false).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Contract = typeof contracts.$inferSelect;
export type InsertContract = typeof contracts.$inferInsert;

// ─── Contractor Visits ────────────────────────────────────────────────────────

export const contractorVisits = pgTable("contractor_visits", {
    id: serial("id").primaryKey(),
    contractorId: integer("contractor_id").notNull().references(() => contractors.id),
    contractId: integer("contract_id").notNull().references(() => contracts.id),
    gatePassCode: varchar("gate_pass_code", { length: 32 }),
    vehicleRegNumber: varchar("vehicle_reg_number", { length: 32 }),
    timeIn: timestamp("time_in", { withTimezone: true }),
    timeOut: timestamp("time_out", { withTimezone: true }),
    status: contractorVisitStatusEnum("status").default("checked_in").notNull(),
    processedById: integer("processed_by_id").references(() => users.id),
    processedByName: varchar("processed_by_name", { length: 255 }),
    denialReason: text("denial_reason"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ContractorVisit = typeof contractorVisits.$inferSelect;
export type InsertContractorVisit = typeof contractorVisits.$inferInsert;

// ─── Push Subscriptions (Web Push / PWA) ─────────────────────────────────────

export const pushSubscriptions = pgTable("push_subscriptions", {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: varchar("user_agent", { length: 512 }),
    notifyOnCheckIn: boolean("notify_on_check_in").default(true).notNull(),
    notifyOnPreReg: boolean("notify_on_pre_reg").default(true).notNull(),
    notifyOnBlacklist: boolean("notify_on_blacklist").default(true).notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type PushSub = typeof pushSubscriptions.$inferSelect;
export type InsertPushSub = typeof pushSubscriptions.$inferInsert;

// ─── Relations ────────────────────────────────────────────────────────────────

export const visitsRelations = relations(visits, ({ one }) => ({
    visitor: one(visitors, { fields: [visits.visitorId], references: [visitors.id] }),
    host: one(users, { fields: [visits.hostId], references: [users.id] }),
}));

export const preRegistrationsRelations = relations(preRegistrations, ({ one }) => ({
    officer: one(users, { fields: [preRegistrations.officerId], references: [users.id] }),
}));

export const contractorVisitsRelations = relations(contractorVisits, ({ one }) => ({
    contractor: one(contractors, { fields: [contractorVisits.contractorId], references: [contractors.id] }),
    contract: one(contracts, { fields: [contractorVisits.contractId], references: [contracts.id] }),
}));

export const contractsRelations = relations(contracts, ({ one }) => ({
    contractor: one(contractors, { fields: [contracts.contractorId], references: [contractors.id] }),
}));

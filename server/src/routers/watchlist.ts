// ─── Watchlist / Blacklist Router ──────────────────────────────────────────────
import { z } from "zod";
import { eq, and, like, or, desc, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, adminProcedure, gateProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { blacklist, blacklistOverrides, visitors } from "../db/schema.js";

export const watchlistRouter = router({
    // ─── List Watchlist (paginated, searchable) ───────────────────────────────
    list: protectedProcedure
        .input(z.object({
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(20),
            search: z.string().optional(),
            activeOnly: z.boolean().default(true),
        }).optional())
        .query(async ({ input }) => {
            const page = input?.page ?? 1;
            const limit = input?.limit ?? 20;
            const offset = (page - 1) * limit;

            const conditions = [];
            if (input?.activeOnly !== false) {
                conditions.push(eq(blacklist.active, true));
            }
            if (input?.search && input.search.length >= 2) {
                const pattern = `%${input.search}%`;
                conditions.push(or(
                    like(blacklist.fullName, pattern),
                    like(blacklist.idNumber, pattern),
                )!);
            }

            const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

            const [data, countResult] = await Promise.all([
                db.query.blacklist.findMany({
                    where: whereClause,
                    orderBy: desc(blacklist.createdAt),
                    limit,
                    offset,
                }),
                db.select({ count: sql<number>`count(*)::int` })
                    .from(blacklist)
                    .where(whereClause),
            ]);

            return {
                entries: data,
                total: countResult[0]?.count ?? 0,
                page,
                limit,
            };
        }),

    // ─── Check ID Against Watchlist (instant lookup, <50ms target) ────────────
    check: protectedProcedure
        .input(z.object({
            idNumber: z.string().min(4, "ID must be at least 4 characters"),
        }))
        .query(async ({ input }) => {
            const entry = await db.query.blacklist.findFirst({
                where: and(
                    eq(blacklist.idNumber, input.idNumber),
                    eq(blacklist.active, true),
                ),
            });

            if (!entry) {
                return { flagged: false, entry: null };
            }

            return {
                flagged: true,
                entry: {
                    id: entry.id,
                    fullName: entry.fullName,
                    idNumber: entry.idNumber,
                    threatLevel: entry.threatLevel,
                    reason: entry.reason,
                    notes: entry.notes,
                    addedByName: entry.addedByName,
                    createdAt: entry.createdAt,
                },
            };
        }),

    // ─── Add to Watchlist (Admin only) ────────────────────────────────────────
    add: adminProcedure
        .input(z.object({
            fullName: z.string().min(1),
            idNumber: z.string().min(1),
            mobileNumber: z.string().optional(),
            organization: z.string().optional(),
            threatLevel: z.enum(["low", "medium", "high", "critical"]),
            reason: z.string().min(1, "Reason is required"),
            notes: z.string().optional(),
            visitorId: z.number().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            // Check for duplicate
            const existing = await db.query.blacklist.findFirst({
                where: and(
                    eq(blacklist.idNumber, input.idNumber),
                    eq(blacklist.active, true),
                ),
            });
            if (existing) {
                throw new TRPCError({
                    code: "CONFLICT",
                    message: `ID ${input.idNumber} is already on the watchlist.`,
                });
            }

            const [entry] = await db.insert(blacklist).values({
                visitorId: input.visitorId ?? null,
                fullName: input.fullName,
                idNumber: input.idNumber,
                mobileNumber: input.mobileNumber ?? null,
                organization: input.organization ?? null,
                threatLevel: input.threatLevel,
                reason: input.reason,
                notes: input.notes ?? null,
                addedById: ctx.session.userId,
                addedByName: ctx.session.name,
            }).returning();

            // Also flag the visitor record if linked
            if (input.visitorId) {
                await db.update(visitors)
                    .set({ flagged: true, flagReason: input.reason, updatedAt: new Date() })
                    .where(eq(visitors.id, input.visitorId));
            }

            await auditLog(ctx, "WATCHLIST_ADDED", {
                entityType: "blacklist",
                entityId: entry!.id,
                extra: {
                    fullName: input.fullName,
                    idNumber: input.idNumber,
                    threatLevel: input.threatLevel,
                    reason: input.reason,
                },
            });

            return entry!;
        }),

    // ─── Remove from Watchlist (Admin only) ───────────────────────────────────
    remove: adminProcedure
        .input(z.object({
            id: z.number(),
            removalReason: z.string().min(1, "Removal reason is required"),
        }))
        .mutation(async ({ input, ctx }) => {
            const [updated] = await db.update(blacklist)
                .set({
                    active: false,
                    removedById: ctx.session.userId,
                    removedByName: ctx.session.name,
                    removedAt: new Date(),
                    removalReason: input.removalReason,
                    updatedAt: new Date(),
                })
                .where(eq(blacklist.id, input.id))
                .returning();

            // Unflag visitor record if linked
            if (updated?.visitorId) {
                await db.update(visitors)
                    .set({ flagged: false, flagReason: null, updatedAt: new Date() })
                    .where(eq(visitors.id, updated.visitorId));
            }

            await auditLog(ctx, "WATCHLIST_REMOVED", {
                entityType: "blacklist",
                entityId: input.id,
                extra: { removalReason: input.removalReason },
            });

            return updated!;
        }),

    // ─── Admin Override (mandatory justification, audit-logged) ───────────────
    override: adminProcedure
        .input(z.object({
            blacklistId: z.number(),
            visitId: z.number().optional(),
            justification: z.string().min(10, "Justification must be at least 10 characters"),
        }))
        .mutation(async ({ input, ctx }) => {
            const entry = await db.query.blacklist.findFirst({
                where: eq(blacklist.id, input.blacklistId),
            });
            if (!entry) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Watchlist entry not found." });
            }

            // Create override record
            const [override] = await db.insert(blacklistOverrides).values({
                blacklistId: input.blacklistId,
                visitId: input.visitId ?? null,
                approvedById: ctx.session.userId,
                approvedByName: ctx.session.name,
                justification: input.justification,
            }).returning();

            // Increment override count
            await db.update(blacklist)
                .set({
                    overrideCount: sql`${blacklist.overrideCount} + 1`,
                    updatedAt: new Date(),
                })
                .where(eq(blacklist.id, input.blacklistId));

            await auditLog(ctx, "WATCHLIST_OVERRIDE", {
                entityType: "blacklist_override",
                entityId: override!.id,
                extra: {
                    blacklistId: input.blacklistId,
                    subjectName: entry.fullName,
                    subjectIdNumber: entry.idNumber,
                    threatLevel: entry.threatLevel,
                    justification: input.justification,
                },
            });

            return { success: true, overrideId: override!.id };
        }),

    // ─── Update Watchlist Entry (Admin only) ──────────────────────────────────
    update: adminProcedure
        .input(z.object({
            id: z.number(),
            fullName: z.string().min(1).optional(),
            idNumber: z.string().min(1).optional(),
            mobileNumber: z.string().optional(),
            organization: z.string().optional(),
            threatLevel: z.enum(["low", "medium", "high", "critical"]).optional(),
            reason: z.string().min(1).optional(),
            notes: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            const existing = await db.query.blacklist.findFirst({
                where: eq(blacklist.id, input.id),
            });
            if (!existing) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Watchlist entry not found." });
            }

            const { id, ...updates } = input;
            const cleanUpdates: Record<string, unknown> = {};
            for (const [key, value] of Object.entries(updates)) {
                if (value !== undefined) {
                    cleanUpdates[key] = value === "" ? null : value;
                }
            }
            cleanUpdates.updatedAt = new Date();

            const [updated] = await db.update(blacklist)
                .set(cleanUpdates)
                .where(eq(blacklist.id, id))
                .returning();

            await auditLog(ctx, "WATCHLIST_UPDATED", {
                entityType: "blacklist",
                entityId: id,
                extra: { changes: Object.keys(cleanUpdates).filter(k => k !== "updatedAt") },
            });

            return updated!;
        }),
});

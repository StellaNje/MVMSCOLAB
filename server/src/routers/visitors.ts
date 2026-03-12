// ─── Visitors Router ──────────────────────────────────────────────────────────
import { z } from "zod";
import { eq, like, or, sql, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, gateProcedure, adminProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { visitors, visits } from "../db/schema.js";

export const visitorsRouter = router({
    // ─── List Visitors (paginated) ────────────────────────────────────────────
    list: protectedProcedure
        .input(z.object({
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(20),
            search: z.string().optional(),
        }).optional())
        .query(async ({ input }) => {
            const page = input?.page ?? 1;
            const limit = input?.limit ?? 20;
            const offset = (page - 1) * limit;
            const search = input?.search;

            let whereClause;
            if (search && search.length >= 2) {
                const pattern = `%${search}%`;
                whereClause = or(
                    like(visitors.fullName, pattern),
                    like(visitors.idNumber, pattern),
                    like(visitors.mobileNumber, pattern),
                    like(visitors.organization, pattern),
                );
            }

            const [data, countResult] = await Promise.all([
                db.query.visitors.findMany({
                    where: whereClause,
                    orderBy: desc(visitors.createdAt),
                    limit,
                    offset,
                }),
                db.select({ count: sql<number>`count(*)::int` })
                    .from(visitors)
                    .where(whereClause),
            ]);

            return {
                visitors: data,
                total: countResult[0]?.count ?? 0,
                page,
                limit,
                totalPages: Math.ceil((countResult[0]?.count ?? 0) / limit),
            };
        }),

    // ─── Search Visitors ──────────────────────────────────────────────────────
    search: protectedProcedure
        .input(z.object({
            query: z.string().min(2),
        }))
        .query(async ({ input }) => {
            const pattern = `%${input.query}%`;
            return db.query.visitors.findMany({
                where: or(
                    like(visitors.fullName, pattern),
                    like(visitors.idNumber, pattern),
                    like(visitors.mobileNumber, pattern),
                ),
                limit: 20,
                orderBy: desc(visitors.createdAt),
            });
        }),

    // ─── Get Visitor by ID ────────────────────────────────────────────────────
    getById: protectedProcedure
        .input(z.object({ id: z.number() }))
        .query(async ({ input }) => {
            const visitor = await db.query.visitors.findFirst({
                where: eq(visitors.id, input.id),
            });
            if (!visitor) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Visitor not found." });
            }
            return visitor;
        }),

    // ─── Get Visit History for a Visitor ──────────────────────────────────────
    getVisitHistory: protectedProcedure
        .input(z.object({ visitorId: z.number() }))
        .query(async ({ input }) => {
            return db.query.visits.findMany({
                where: eq(visits.visitorId, input.visitorId),
                orderBy: desc(visits.createdAt),
            });
        }),

    // ─── Create Visitor ───────────────────────────────────────────────────────
    create: gateProcedure
        .input(z.object({
            fullName: z.string().min(1, "Full name is required"),
            idNumber: z.string().min(1, "ID number is required"),
            mobileNumber: z.string().optional(),
            email: z.string().email().optional(),
            vehicleRegNumber: z.string().optional(),
            organization: z.string().optional(),
            photoUrl: z.string().optional(),
            idCardImageUrl: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            const [newVisitor] = await db.insert(visitors).values({
                fullName: input.fullName,
                idNumber: input.idNumber,
                mobileNumber: input.mobileNumber ?? null,
                email: input.email ?? null,
                vehicleRegNumber: input.vehicleRegNumber ?? null,
                organization: input.organization ?? null,
                photoUrl: input.photoUrl ?? null,
                idCardImageUrl: input.idCardImageUrl ?? null,
            }).returning();

            await auditLog(ctx, "VISITOR_CREATED", {
                entityType: "visitor",
                entityId: newVisitor!.id,
                extra: { fullName: input.fullName, idNumber: input.idNumber },
            });

            return newVisitor!;
        }),

    // ─── Update Visitor (Admin only) ──────────────────────────────────────────
    update: adminProcedure
        .input(z.object({
            id: z.number(),
            fullName: z.string().min(1).optional(),
            idNumber: z.string().min(1).optional(),
            mobileNumber: z.string().optional(),
            email: z.string().email().optional().or(z.literal("")),
            vehicleRegNumber: z.string().optional(),
            organization: z.string().optional(),
            photoUrl: z.string().optional(),
            idCardImageUrl: z.string().optional(),
            flagged: z.boolean().optional(),
            flagReason: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            const existing = await db.query.visitors.findFirst({
                where: eq(visitors.id, input.id),
            });
            if (!existing) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Visitor not found." });
            }

            const { id, ...updates } = input;
            const cleanUpdates: Record<string, unknown> = {};
            for (const [key, value] of Object.entries(updates)) {
                if (value !== undefined) {
                    cleanUpdates[key] = value === "" ? null : value;
                }
            }
            cleanUpdates.updatedAt = new Date();

            await db.update(visitors)
                .set(cleanUpdates)
                .where(eq(visitors.id, id));

            await auditLog(ctx, "VISITOR_UPDATED", {
                entityType: "visitor",
                entityId: id,
                extra: { changes: Object.keys(cleanUpdates).filter(k => k !== "updatedAt") },
            });

            return db.query.visitors.findFirst({ where: eq(visitors.id, id) });
        }),

    // ─── Delete Visitor (Admin only — soft delete via flag) ───────────────────
    delete: adminProcedure
        .input(z.object({
            id: z.number(),
            reason: z.string().min(1, "Deletion reason is required"),
        }))
        .mutation(async ({ input, ctx }) => {
            const existing = await db.query.visitors.findFirst({
                where: eq(visitors.id, input.id),
            });
            if (!existing) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Visitor not found." });
            }

            // Soft-delete: flag the visitor record with deletion reason
            await db.update(visitors)
                .set({
                    flagged: true,
                    flagReason: `[DELETED] ${input.reason}`,
                    updatedAt: new Date(),
                })
                .where(eq(visitors.id, input.id));

            await auditLog(ctx, "VISITOR_DELETED", {
                entityType: "visitor",
                entityId: input.id,
                extra: { fullName: existing.fullName, idNumber: existing.idNumber, reason: input.reason },
            });

            return { success: true };
        }),
});

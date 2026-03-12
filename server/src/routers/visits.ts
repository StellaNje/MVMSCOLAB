// ─── Visits Router ────────────────────────────────────────────────────────────
import { z } from "zod";
import { eq, and, sql, desc, isNull, isNotNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { randomBytes } from "crypto";
import { router, protectedProcedure, gateProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { visits, visitors, notifications, users } from "../db/schema.js";

function generateGatePassCode(): string {
    return `GP-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export const visitsRouter = router({
    // ─── Dashboard Stats ──────────────────────────────────────────────────────
    stats: protectedProcedure.query(async () => {
        const [result] = await db.select({
            total: sql<number>`count(*)::int`,
            active: sql<number>`count(*) filter (where ${visits.status} = 'checked_in')::int`,
            checkedOut: sql<number>`count(*) filter (where ${visits.status} = 'checked_out')::int`,
            denied: sql<number>`count(*) filter (where ${visits.status} = 'denied')::int`,
            today: sql<number>`count(*) filter (where ${visits.createdAt}::date = current_date)::int`,
        }).from(visits);

        return result!;
    }),

    // ─── Active Visits (currently on-site) ────────────────────────────────────
    active: protectedProcedure.query(async () => {
        return db.select({
            visit: visits,
            visitor: visitors,
        })
            .from(visits)
            .innerJoin(visitors, eq(visits.visitorId, visitors.id))
            .where(eq(visits.status, "checked_in"))
            .orderBy(desc(visits.timeIn));
    }),

    // ─── List Visits (paginated, for reports) ─────────────────────────────────
    list: protectedProcedure
        .input(z.object({
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(20),
            status: z.enum(["pre_registered", "approved", "checked_in", "checked_out", "denied", "cancelled"]).optional(),
        }).optional())
        .query(async ({ input }) => {
            const page = input?.page ?? 1;
            const limit = input?.limit ?? 20;
            const offset = (page - 1) * limit;

            let whereClause;
            if (input?.status) {
                whereClause = eq(visits.status, input.status);
            }

            const [data, countResult] = await Promise.all([
                db.select({
                    visit: visits,
                    visitor: visitors,
                })
                    .from(visits)
                    .innerJoin(visitors, eq(visits.visitorId, visitors.id))
                    .where(whereClause)
                    .orderBy(desc(visits.createdAt))
                    .limit(limit)
                    .offset(offset),
                db.select({ count: sql<number>`count(*)::int` })
                    .from(visits)
                    .where(whereClause),
            ]);

            return {
                visits: data,
                total: countResult[0]?.count ?? 0,
                page,
                limit,
                totalPages: Math.ceil((countResult[0]?.count ?? 0) / limit),
            };
        }),

    // ─── Create Visit (Guard: new visitor walk-in) ────────────────────────────
    create: gateProcedure
        .input(z.object({
            visitorId: z.number(),
            hostId: z.number().optional(),
            hostName: z.string().optional(),
            hostServiceNumber: z.string().optional(),
            hostRank: z.string().optional(),
            hostUnit: z.string().optional(),
            purpose: z.string().optional(),
            vehicleRegNumber: z.string().optional(),
            visitorType: z.enum(["family", "personal", "official", "contractor", "delivery", "vip", "medical"]).optional(),
            notes: z.string().optional(),
            preRegistrationId: z.number().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            const gatePassCode = generateGatePassCode();

            const [visit] = await db.insert(visits).values({
                visitorId: input.visitorId,
                hostId: input.hostId ?? null,
                hostName: input.hostName ?? null,
                hostServiceNumber: input.hostServiceNumber ?? null,
                hostRank: input.hostRank ?? null,
                hostUnit: input.hostUnit ?? null,
                purpose: input.purpose ?? null,
                vehicleRegNumber: input.vehicleRegNumber ?? null,
                visitorType: input.visitorType ?? "personal",
                timeIn: new Date(),
                status: "checked_in",
                gatePassCode,
                preRegistrationId: input.preRegistrationId ?? null,
                processedById: ctx.session.userId,
                notes: input.notes ?? null,
            }).returning();

            // Get visitor name for notification
            const visitor = await db.query.visitors.findFirst({
                where: eq(visitors.id, input.visitorId),
            });

            // Notify host officer if specified
            if (input.hostId) {
                await db.insert(notifications).values({
                    recipientId: input.hostId,
                    type: "visitor_arrived",
                    title: "Visitor Arrived",
                    message: `${visitor?.fullName ?? "A visitor"} has arrived and checked in at the gate. Gate Pass: ${gatePassCode}`,
                    relatedVisitId: visit!.id,
                });
            }

            await auditLog(ctx, "VISIT_CREATED", {
                entityType: "visit",
                entityId: visit!.id,
                extra: {
                    visitorId: input.visitorId,
                    visitorName: visitor?.fullName,
                    gatePassCode,
                    hostName: input.hostName,
                },
            });

            return visit!;
        }),

    // ─── Check In (pre-registered → checked_in) ──────────────────────────────
    checkIn: gateProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input, ctx }) => {
            const visit = await db.query.visits.findFirst({
                where: eq(visits.id, input.id),
            });

            if (!visit) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Visit not found." });
            }

            if (visit.status !== "pre_registered" && visit.status !== "approved") {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Cannot check in a visit with status: ${visit.status}`,
                });
            }

            const gatePassCode = visit.gatePassCode || generateGatePassCode();

            const [updated] = await db.update(visits)
                .set({
                    status: "checked_in",
                    timeIn: new Date(),
                    gatePassCode,
                    processedById: ctx.session.userId,
                    updatedAt: new Date(),
                })
                .where(eq(visits.id, input.id))
                .returning();

            // Notify host
            if (visit.hostId) {
                const visitor = await db.query.visitors.findFirst({
                    where: eq(visitors.id, visit.visitorId),
                });
                await db.insert(notifications).values({
                    recipientId: visit.hostId,
                    type: "check_in",
                    title: "Visitor Checked In",
                    message: `${visitor?.fullName ?? "Your visitor"} has been checked in at the gate.`,
                    relatedVisitId: visit.id,
                });
            }

            await auditLog(ctx, "VISIT_CHECKED_IN", {
                entityType: "visit",
                entityId: input.id,
                extra: { gatePassCode },
            });

            return updated!;
        }),

    // ─── Check Out ────────────────────────────────────────────────────────────
    checkOut: gateProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input, ctx }) => {
            const visit = await db.query.visits.findFirst({
                where: eq(visits.id, input.id),
            });

            if (!visit) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Visit not found." });
            }

            if (visit.status !== "checked_in") {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Cannot check out a visit with status: ${visit.status}`,
                });
            }

            const [updated] = await db.update(visits)
                .set({
                    status: "checked_out",
                    timeOut: new Date(),
                    updatedAt: new Date(),
                })
                .where(eq(visits.id, input.id))
                .returning();

            await auditLog(ctx, "VISIT_CHECKED_OUT", {
                entityType: "visit",
                entityId: input.id,
            });

            return updated!;
        }),
});

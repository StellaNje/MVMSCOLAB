// ─── Pre-Registrations Router ─────────────────────────────────────────────────
import { z } from "zod";
import { eq, desc, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, officerProcedure, gateProcedure, protectedProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { preRegistrations, notifications, users } from "../db/schema.js";

export const preRegistrationsRouter = router({
    // ─── List My Pre-Registrations (officer's own) ────────────────────────────
    list: officerProcedure.query(async ({ ctx }) => {
        return db.query.preRegistrations.findMany({
            where: eq(preRegistrations.officerId, ctx.session.userId),
            orderBy: desc(preRegistrations.createdAt),
        });
    }),

    // ─── Pending Pre-Registrations (for gate control) ─────────────────────────
    pending: gateProcedure.query(async () => {
        return db.query.preRegistrations.findMany({
            where: eq(preRegistrations.status, "pending"),
            orderBy: desc(preRegistrations.expectedDate),
        });
    }),

    // ─── Today's Pre-Registrations (for gate control) ─────────────────────────
    today: gateProcedure.query(async () => {
        return db.select()
            .from(preRegistrations)
            .where(sql`${preRegistrations.expectedDate}::date = current_date AND ${preRegistrations.status} IN ('pending', 'notified')`)
            .orderBy(preRegistrations.expectedDate);
    }),

    // ─── Create Pre-Registration ──────────────────────────────────────────────
    create: officerProcedure
        .input(z.object({
            visitorName: z.string().min(1, "Visitor name is required"),
            visitorIdNumber: z.string().optional(),
            visitorMobile: z.string().optional(),
            visitorOrganization: z.string().optional(),
            vehicleRegNumber: z.string().optional(),
            purpose: z.string().optional(),
            expectedDate: z.date(),
            expectedTimeFrom: z.string().optional(),
            expectedTimeTo: z.string().optional(),
            notes: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            // Get officer details for denormalization
            const officer = await db.query.users.findFirst({
                where: eq(users.id, ctx.session.userId),
            });

            const [preReg] = await db.insert(preRegistrations).values({
                officerId: ctx.session.userId,
                officerName: officer?.name ?? ctx.session.name,
                officerServiceNumber: officer?.serviceNumber ?? ctx.session.serviceNumber,
                officerRank: officer?.rank ?? ctx.session.rank,
                visitorName: input.visitorName,
                visitorIdNumber: input.visitorIdNumber ?? null,
                visitorMobile: input.visitorMobile ?? null,
                visitorOrganization: input.visitorOrganization ?? null,
                vehicleRegNumber: input.vehicleRegNumber ?? null,
                purpose: input.purpose ?? null,
                expectedDate: input.expectedDate,
                expectedTimeFrom: input.expectedTimeFrom ?? null,
                expectedTimeTo: input.expectedTimeTo ?? null,
                status: "pending",
                notes: input.notes ?? null,
            }).returning();

            // Notify all gate personnel
            const gatePersonnel = await db.query.users.findMany({
                where: eq(users.role, "gate_personnel"),
            });
            if (gatePersonnel.length > 0) {
                await db.insert(notifications).values(
                    gatePersonnel.map((guard) => ({
                        recipientId: guard.id,
                        recipientRole: "gate_personnel" as const,
                        type: "pre_registration" as const,
                        title: "New Pre-Registration",
                        message: `${officer?.rank ?? ""} ${officer?.name ?? "An officer"} has pre-registered visitor "${input.visitorName}" expected on ${input.expectedDate.toLocaleDateString()}.`,
                        relatedPreRegId: preReg!.id,
                    }))
                );
            }

            await auditLog(ctx, "PRE_REGISTRATION_CREATED", {
                entityType: "pre_registration",
                entityId: preReg!.id,
                extra: { visitorName: input.visitorName, expectedDate: input.expectedDate.toISOString() },
            });

            return preReg!;
        }),

    // ─── Cancel Pre-Registration ──────────────────────────────────────────────
    cancel: officerProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input, ctx }) => {
            const preReg = await db.query.preRegistrations.findFirst({
                where: eq(preRegistrations.id, input.id),
            });

            if (!preReg) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Pre-registration not found." });
            }

            // Officers can only cancel their own
            if (preReg.officerId !== ctx.session.userId && ctx.session.role !== "admin") {
                throw new TRPCError({ code: "FORBIDDEN", message: "You can only cancel your own pre-registrations." });
            }

            if (preReg.status !== "pending" && preReg.status !== "notified") {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Cannot cancel a pre-registration with status: ${preReg.status}`,
                });
            }

            const [updated] = await db.update(preRegistrations)
                .set({ status: "cancelled", updatedAt: new Date() })
                .where(eq(preRegistrations.id, input.id))
                .returning();

            await auditLog(ctx, "PRE_REGISTRATION_CANCELLED", {
                entityType: "pre_registration",
                entityId: input.id,
            });

            return updated!;
        }),

    // ─── Count pending (for dashboard badge) ──────────────────────────────────
    pendingCount: protectedProcedure.query(async () => {
        const [result] = await db.select({
            count: sql<number>`count(*)::int`,
        })
            .from(preRegistrations)
            .where(eq(preRegistrations.status, "pending"));
        return result?.count ?? 0;
    }),
});

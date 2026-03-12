// ─── Contractor Visits Router ─────────────────────────────────────────────────
import { z } from "zod";
import { eq, and, desc, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { randomBytes } from "crypto";
import { router, protectedProcedure, gateProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { contractorVisits, contractors, contracts } from "../db/schema.js";

function generateGatePassCode(): string {
    return `CG-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export const contractorVisitsRouter = router({
    // ─── Active Contractor Count (dashboard stat) ─────────────────────────────
    stats: protectedProcedure.query(async () => {
        const [result] = await db.select({
            active: sql<number>`count(*) filter (where ${contractorVisits.status} = 'checked_in')::int`,
            todayTotal: sql<number>`count(*) filter (where ${contractorVisits.createdAt}::date = current_date)::int`,
        }).from(contractorVisits);
        return result!;
    }),

    // ─── Active Contractor Visits (currently on-site) ─────────────────────────
    active: protectedProcedure.query(async () => {
        return db.select({
            visit: contractorVisits,
            contractor: contractors,
        })
            .from(contractorVisits)
            .innerJoin(contractors, eq(contractorVisits.contractorId, contractors.id))
            .where(eq(contractorVisits.status, "checked_in"))
            .orderBy(desc(contractorVisits.timeIn));
    }),

    // ─── Check In Contractor ──────────────────────────────────────────────────
    checkIn: gateProcedure
        .input(z.object({
            contractorId: z.number(),
            contractId: z.number(),
            vehicleRegNumber: z.string().optional(),
            notes: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            // Validate contractor is active
            const contractor = await db.query.contractors.findFirst({
                where: eq(contractors.id, input.contractorId),
            });
            if (!contractor || contractor.status !== "active") {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Contractor is ${contractor?.status ?? "not found"}. Cannot check in.`,
                });
            }

            // Validate contract is active and within date range
            const contract = await db.query.contracts.findFirst({
                where: eq(contracts.id, input.contractId),
            });
            if (!contract) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Contract not found." });
            }
            if (contract.status !== "active") {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Contract status is "${contract.status}". Only active contracts allow entry.`,
                });
            }

            const now = new Date();
            if (now < contract.startDate || now > contract.endDate) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Contract is outside valid date range (${contract.startDate.toLocaleDateString()} - ${contract.endDate.toLocaleDateString()}).`,
                });
            }

            // Validate working hours
            const currentTime = now.toTimeString().slice(0, 5); // "HH:MM"
            if (contract.allowedTimeFrom && contract.allowedTimeTo) {
                if (currentTime < contract.allowedTimeFrom || currentTime > contract.allowedTimeTo) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Outside allowed hours (${contract.allowedTimeFrom} - ${contract.allowedTimeTo}). Current time: ${currentTime}.`,
                    });
                }
            }

            const gatePassCode = generateGatePassCode();

            const [visit] = await db.insert(contractorVisits).values({
                contractorId: input.contractorId,
                contractId: input.contractId,
                gatePassCode,
                vehicleRegNumber: input.vehicleRegNumber ?? null,
                timeIn: now,
                status: "checked_in",
                processedById: ctx.session.userId,
                processedByName: ctx.session.name,
                notes: input.notes ?? null,
            }).returning();

            await auditLog(ctx, "CONTRACTOR_CHECKED_IN", {
                entityType: "contractor_visit",
                entityId: visit!.id,
                extra: {
                    contractorName: contractor.fullName,
                    contractNumber: contract.contractNumber,
                    gatePassCode,
                },
            });

            return visit!;
        }),

    // ─── Check Out Contractor ─────────────────────────────────────────────────
    checkOut: gateProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input, ctx }) => {
            const visit = await db.query.contractorVisits.findFirst({
                where: eq(contractorVisits.id, input.id),
            });
            if (!visit) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Contractor visit not found." });
            }
            if (visit.status !== "checked_in") {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Cannot check out a visit with status: ${visit.status}`,
                });
            }

            const [updated] = await db.update(contractorVisits)
                .set({
                    status: "checked_out",
                    timeOut: new Date(),
                    updatedAt: new Date(),
                })
                .where(eq(contractorVisits.id, input.id))
                .returning();

            await auditLog(ctx, "CONTRACTOR_CHECKED_OUT", {
                entityType: "contractor_visit",
                entityId: input.id,
            });

            return updated!;
        }),
});

// ─── Contracts Router ─────────────────────────────────────────────────────────
import { z } from "zod";
import { eq, desc, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, adminProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { contracts, users } from "../db/schema.js";

export const contractsRouter = router({
    // ─── List Contracts for a Contractor ──────────────────────────────────────
    listByContractor: protectedProcedure
        .input(z.object({ contractorId: z.number() }))
        .query(async ({ input }) => {
            return db.query.contracts.findMany({
                where: eq(contracts.contractorId, input.contractorId),
                orderBy: desc(contracts.createdAt),
            });
        }),

    // ─── Create Contract ──────────────────────────────────────────────────────
    create: adminProcedure
        .input(z.object({
            contractorId: z.number(),
            contractNumber: z.string().optional(),
            description: z.string().optional(),
            startDate: z.date(),
            endDate: z.date(),
            accessZones: z.string().min(1, "Access zones are required"),
            clearanceRequired: z.enum(["unclassified", "confidential", "secret", "top_secret"]).default("unclassified"),
            allowedDays: z.string().default("Mon-Fri"),
            allowedTimeFrom: z.string().default("08:00"),
            allowedTimeTo: z.string().default("17:00"),
            hostId: z.number().optional(),
            notes: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            // Get host details if provided
            let hostName: string | null = null;
            let hostServiceNumber: string | null = null;
            let hostRank: string | null = null;
            let hostUnit: string | null = null;

            if (input.hostId) {
                const host = await db.query.users.findFirst({
                    where: eq(users.id, input.hostId),
                });
                if (host) {
                    hostName = host.name;
                    hostServiceNumber = host.serviceNumber;
                    hostRank = host.rank;
                    hostUnit = host.unit;
                }
            }

            const [contract] = await db.insert(contracts).values({
                contractorId: input.contractorId,
                contractNumber: input.contractNumber ?? null,
                description: input.description ?? null,
                startDate: input.startDate,
                endDate: input.endDate,
                accessZones: input.accessZones,
                clearanceRequired: input.clearanceRequired,
                allowedDays: input.allowedDays,
                allowedTimeFrom: input.allowedTimeFrom,
                allowedTimeTo: input.allowedTimeTo,
                hostId: input.hostId ?? null,
                hostName,
                hostServiceNumber,
                hostRank,
                hostUnit,
                status: "pending_approval",
                notes: input.notes ?? null,
            }).returning();

            await auditLog(ctx, "CONTRACT_CREATED", {
                entityType: "contract",
                entityId: contract!.id,
                extra: {
                    contractorId: input.contractorId,
                    contractNumber: input.contractNumber,
                },
            });

            return contract!;
        }),

    // ─── Approve Contract ─────────────────────────────────────────────────────
    approve: adminProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input, ctx }) => {
            const contract = await db.query.contracts.findFirst({
                where: eq(contracts.id, input.id),
            });
            if (!contract) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Contract not found." });
            }
            if (contract.status !== "pending_approval") {
                throw new TRPCError({ code: "BAD_REQUEST", message: `Cannot approve contract with status: ${contract.status}` });
            }

            const [updated] = await db.update(contracts)
                .set({
                    status: "active",
                    approvedById: ctx.session.userId,
                    approvedByName: ctx.session.name,
                    approvedAt: new Date(),
                    updatedAt: new Date(),
                })
                .where(eq(contracts.id, input.id))
                .returning();

            await auditLog(ctx, "CONTRACT_APPROVED", {
                entityType: "contract",
                entityId: input.id,
            });

            return updated!;
        }),

    // ─── Renew Contract ───────────────────────────────────────────────────────
    renew: adminProcedure
        .input(z.object({
            id: z.number(),
            newEndDate: z.date(),
        }))
        .mutation(async ({ input, ctx }) => {
            const [updated] = await db.update(contracts)
                .set({
                    endDate: input.newEndDate,
                    status: "active",
                    notified7Days: false,
                    notified1Day: false,
                    updatedAt: new Date(),
                })
                .where(eq(contracts.id, input.id))
                .returning();

            await auditLog(ctx, "CONTRACT_RENEWED", {
                entityType: "contract",
                entityId: input.id,
                extra: { newEndDate: input.newEndDate.toISOString() },
            });

            return updated!;
        }),

    // ─── Suspend Contract ─────────────────────────────────────────────────────
    suspend: adminProcedure
        .input(z.object({
            id: z.number(),
            reason: z.string().min(1, "Suspension reason is required"),
        }))
        .mutation(async ({ input, ctx }) => {
            const [updated] = await db.update(contracts)
                .set({
                    status: "suspended",
                    notes: input.reason,
                    updatedAt: new Date(),
                })
                .where(eq(contracts.id, input.id))
                .returning();

            await auditLog(ctx, "CONTRACT_SUSPENDED", {
                entityType: "contract",
                entityId: input.id,
                extra: { reason: input.reason },
            });

            return updated!;
        }),
});

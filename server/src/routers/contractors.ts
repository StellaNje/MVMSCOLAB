// ─── Contractors Router ───────────────────────────────────────────────────────
import { z } from "zod";
import { eq, like, or, desc, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, adminProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { contractors } from "../db/schema.js";

export const contractorsRouter = router({
    // ─── List Contractors ─────────────────────────────────────────────────────
    list: protectedProcedure
        .input(z.object({
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(20),
            status: z.enum(["active", "suspended", "blacklisted", "inactive"]).optional(),
            search: z.string().optional(),
        }).optional())
        .query(async ({ input }) => {
            const page = input?.page ?? 1;
            const limit = input?.limit ?? 20;
            const offset = (page - 1) * limit;

            let whereClause;
            if (input?.status) {
                whereClause = eq(contractors.status, input.status);
            }
            if (input?.search && input.search.length >= 2) {
                const pattern = `%${input.search}%`;
                const searchCondition = or(
                    like(contractors.fullName, pattern),
                    like(contractors.idNumber, pattern),
                    like(contractors.company, pattern),
                );
                whereClause = whereClause ? sql`${whereClause} AND ${searchCondition}` : searchCondition;
            }

            const [data, countResult] = await Promise.all([
                db.query.contractors.findMany({
                    where: whereClause,
                    orderBy: desc(contractors.createdAt),
                    limit,
                    offset,
                }),
                db.select({ count: sql<number>`count(*)::int` })
                    .from(contractors)
                    .where(whereClause),
            ]);

            return {
                contractors: data,
                total: countResult[0]?.count ?? 0,
                page,
                limit,
            };
        }),

    // ─── Search Contractors ───────────────────────────────────────────────────
    search: protectedProcedure
        .input(z.object({ query: z.string().min(2) }))
        .query(async ({ input }) => {
            const pattern = `%${input.query}%`;
            return db.query.contractors.findMany({
                where: or(
                    like(contractors.fullName, pattern),
                    like(contractors.idNumber, pattern),
                    like(contractors.company, pattern),
                ),
                limit: 20,
            });
        }),

    // ─── Get Contractor by ID ────────────────────────────────────────────────
    getById: protectedProcedure
        .input(z.object({ id: z.number() }))
        .query(async ({ input }) => {
            const contractor = await db.query.contractors.findFirst({
                where: eq(contractors.id, input.id),
            });
            if (!contractor) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Contractor not found." });
            }
            return contractor;
        }),

    // ─── Create Contractor ───────────────────────────────────────────────────
    create: adminProcedure
        .input(z.object({
            fullName: z.string().min(1),
            idNumber: z.string().min(1),
            mobileNumber: z.string().optional(),
            email: z.string().email().optional(),
            company: z.string().min(1),
            jobTitle: z.string().optional(),
            companyAddress: z.string().optional(),
            companyPhone: z.string().optional(),
            clearanceLevel: z.enum(["unclassified", "confidential", "secret", "top_secret"]).default("unclassified"),
            photoUrl: z.string().optional(),
            idCardImageUrl: z.string().optional(),
            notes: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            const [contractor] = await db.insert(contractors).values({
                fullName: input.fullName,
                idNumber: input.idNumber,
                mobileNumber: input.mobileNumber ?? null,
                email: input.email ?? null,
                company: input.company,
                jobTitle: input.jobTitle ?? null,
                companyAddress: input.companyAddress ?? null,
                companyPhone: input.companyPhone ?? null,
                clearanceLevel: input.clearanceLevel,
                photoUrl: input.photoUrl ?? null,
                idCardImageUrl: input.idCardImageUrl ?? null,
                registeredById: ctx.session.userId,
                registeredByName: ctx.session.name,
                notes: input.notes ?? null,
            }).returning();

            await auditLog(ctx, "CONTRACTOR_CREATED", {
                entityType: "contractor",
                entityId: contractor!.id,
                extra: { fullName: input.fullName, company: input.company },
            });

            return contractor!;
        }),

    // ─── Suspend Contractor ──────────────────────────────────────────────────
    suspend: adminProcedure
        .input(z.object({
            id: z.number(),
            reason: z.string().min(1, "Suspension reason is required"),
        }))
        .mutation(async ({ input, ctx }) => {
            const [updated] = await db.update(contractors)
                .set({
                    status: "suspended",
                    suspensionReason: input.reason,
                    updatedAt: new Date(),
                })
                .where(eq(contractors.id, input.id))
                .returning();

            await auditLog(ctx, "CONTRACTOR_SUSPENDED", {
                entityType: "contractor",
                entityId: input.id,
                extra: { reason: input.reason },
            });

            return updated!;
        }),

    // ─── Reinstate Contractor ────────────────────────────────────────────────
    reinstate: adminProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input, ctx }) => {
            const [updated] = await db.update(contractors)
                .set({
                    status: "active",
                    suspensionReason: null,
                    updatedAt: new Date(),
                })
                .where(eq(contractors.id, input.id))
                .returning();

            await auditLog(ctx, "CONTRACTOR_REINSTATED", {
                entityType: "contractor",
                entityId: input.id,
            });

            return updated!;
        }),
});

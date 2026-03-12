// ─── Users Router ─────────────────────────────────────────────────────────────
import { z } from "zod";
import crypto from "crypto";
import { eq, ne, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, adminProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { hashPassword } from "../lib/password.js";
import { encryptPII, decryptPII } from "../lib/crypto.js";

const stigPasswordSchema = z.string()
    .min(12, "Password must be at least 12 characters (STIG compliance)")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{12,}$/, "Password must contain uppercase, lowercase, number, and special character");

export const usersRouter = router({
    // ─── List All Users (Admin only) ──────────────────────────────────────────
    list: adminProcedure.query(async () => {
        const result = await db.query.users.findMany({
            columns: {
                id: true,
                name: true,
                email: true,
                role: true,
                serviceNumber: true,
                rank: true,
                unit: true,
                phone: true,
                active: true,
                lastSignedIn: true,
                createdAt: true,
            },
            orderBy: (users, { asc }) => [asc(users.name)],
        });

        return result.map(u => ({
            ...u,
            email: decryptPII(u.email),
            serviceNumber: decryptPII(u.serviceNumber)
        }));
    }),

    // ─── List Pending Users (Admin only) ──────────────────────────────────────
    getPending: adminProcedure.query(async () => {
        const result = await db.query.users.findMany({
            where: eq(users.status, 'pending'),
            columns: {
                id: true,
                name: true,
                email: true,
                role: true,
                serviceNumber: true,
                rank: true,
                unit: true,
                status: true,
                createdAt: true,
            },
            orderBy: (users, { asc }) => [asc(users.createdAt)],
        });

        return result.map(u => ({
            ...u,
            email: decryptPII(u.email),
            serviceNumber: decryptPII(u.serviceNumber)
        }));
    }),

    // ─── Approve Pending User (Admin only) ───────────────────────────────────
    approve: adminProcedure
        .input(z.object({ userId: z.number() }))
        .mutation(async ({ input, ctx }) => {
            const token = crypto.randomBytes(32).toString("hex");
            const expiry = new Date();
            expiry.setHours(expiry.getHours() + 24); // 24-hour token validity (STIG)

            await db.update(users)
                .set({
                    status: 'active',
                    activationToken: token,
                    activationTokenExpiresAt: expiry,
                    activationAudit: JSON.stringify({ approvedBy: ctx.session.userId, timestamp: new Date() }),
                    updatedAt: new Date()
                })
                .where(eq(users.id, input.userId));

            await auditLog(ctx, "USER_APPROVED", {
                entityType: "user",
                entityId: input.userId,
            });

            // [MOCK] Trigger "Account Activated" template email containing the setup link:
            // https://mvms.base.mil/setup?token=${token}

            return { success: true, message: "User approved. Activation email sent." };
        }),

    // ─── Deny Pending User (Admin only) ──────────────────────────────────────
    deny: adminProcedure
        .input(z.object({ userId: z.number() }))
        .mutation(async ({ input, ctx }) => {
            await db.update(users)
                .set({
                    status: 'denied',
                    updatedAt: new Date()
                })
                .where(eq(users.id, input.userId));

            await auditLog(ctx, "USER_DENIED", {
                entityType: "user",
                entityId: input.userId,
            });

            return { success: true, message: "User registration denied." };
        }),

    // ─── List Officers (for dropdowns — pre-reg, gate control, contracts) ─────
    officers: protectedProcedure.query(async () => {
        const result = await db.query.users.findMany({
            where: eq(users.active, true),
            columns: {
                id: true,
                name: true,
                serviceNumber: true,
                rank: true,
                unit: true,
            },
            orderBy: (users, { asc }) => [asc(users.name)],
        });

        return result.map(u => ({
            ...u,
            serviceNumber: decryptPII(u.serviceNumber)
        }));
    }),

    // ─── Update Role (Admin only) ─────────────────────────────────────────────
    updateRole: adminProcedure
        .input(z.object({
            userId: z.number(),
            role: z.enum(["admin", "officer", "gate_personnel"]),
        }))
        .mutation(async ({ input, ctx }) => {
            // Prevent demoting yourself
            if (input.userId === ctx.session.userId) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Cannot change your own role.",
                });
            }

            await db.update(users)
                .set({ role: input.role, updatedAt: new Date() })
                .where(eq(users.id, input.userId));

            await auditLog(ctx, "USER_ROLE_UPDATED", {
                entityType: "user",
                entityId: input.userId,
                extra: { newRole: input.role },
            });

            return { success: true };
        }),

    // ─── Update Own Profile ───────────────────────────────────────────────────
    updateProfile: protectedProcedure
        .input(z.object({
            phone: z.string().optional(),
            email: z.string().email().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            await db.update(users)
                .set({
                    phone: input.phone,
                    email: input.email ? encryptPII(input.email) : undefined,
                    updatedAt: new Date(),
                })
                .where(eq(users.id, ctx.session.userId));

            await auditLog(ctx, "USER_PROFILE_UPDATED", {
                entityType: "user",
                entityId: ctx.session.userId,
            });

            return { success: true };
        }),

    // ─── Create User (Admin only — for initial setup) ─────────────────────────
    create: adminProcedure
        .input(z.object({
            name: z.string().min(1),
            serviceNumber: z.string().min(1),
            password: stigPasswordSchema,
            role: z.enum(["admin", "officer", "gate_personnel"]),
            rank: z.string().optional(),
            unit: z.string().optional(),
            phone: z.string().optional(),
            email: z.string().email().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            // Check for duplicate service number
            const encryptedServiceNo = encryptPII(input.serviceNumber)!;
            const existing = await db.query.users.findFirst({
                where: eq(users.serviceNumber, encryptedServiceNo),
            });
            if (existing) {
                throw new TRPCError({
                    code: "CONFLICT",
                    message: `Service number ${input.serviceNumber} already exists.`,
                });
            }

            const passwordHash = await hashPassword(input.password);

            const [newUser] = await db.insert(users).values({
                name: input.name,
                serviceNumber: encryptedServiceNo,
                passwordHash,
                role: input.role,
                rank: input.rank ?? null,
                unit: input.unit ?? null,
                phone: input.phone ?? null,
                email: input.email ? encryptPII(input.email) : null,
            }).returning({ id: users.id });

            await auditLog(ctx, "USER_CREATED", {
                entityType: "user",
                entityId: newUser!.id,
                extra: { serviceNumber: input.serviceNumber, role: input.role },
            });

            return { id: newUser!.id };
        }),
});

// ─── Auth Router ──────────────────────────────────────────────────────────────
import { z } from "zod";
import { eq, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure, protectedProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { generateTokens, verifyRefreshToken, getSession, revokeSession } from "../lib/auth.js";
import { encryptPII, decryptPII } from "../lib/crypto.js";
import { redis } from "../lib/redis.js";

const stigPasswordSchema = z.string()
    .min(12, "Password must be at least 12 characters (STIG compliance)")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{12,}$/, "Password must contain uppercase, lowercase, number, and special character");
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure, protectedProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { generateTokens, verifyRefreshToken, getSession, revokeSession } from "../lib/auth.js";

export const authRouter = router({
    // ─── Login ────────────────────────────────────────────────────────────────
    login: publicProcedure
        .input(z.object({
            serviceNumber: z.string().min(1, "Service number is required"),
            password: z.string().min(1, "Password is required"),
        }))
        .mutation(async ({ input, ctx }) => {
            // Find user by encrypted service number OR plain text OR even email for legacy fallbacks
            const encryptedServiceNo = encryptPII(input.serviceNumber)!;
            const user = await db.query.users.findFirst({
                where: or(
                    eq(users.serviceNumber, encryptedServiceNo),
                    eq(users.serviceNumber, input.serviceNumber),
                    eq(users.email, encryptedServiceNo),
                    eq(users.email, input.serviceNumber)
                ),
            });

            if (!user || !user.passwordHash) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: "Invalid credentials. Service number or password is incorrect.",
                });
            }

            // Skip status check for existing users (migration safety)
            if (user.id && !user.status) {
                // Legacy user - auto-approve
                await db.update(users).set({ status: 'active' }).where(eq(users.id, user.id));
                user.status = 'active';
            }

            if (user.status !== 'active') { // Bypass 'active' boolean which may be null
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: user.status === 'pending'
                        ? "Account is pending Admin approval. Please wait for an activation email."
                        : "Account is deactivated or denied. Contact your administrator.",
                });
            }

            // STIG Lockout Check
            const lockoutKey = `lockout:${user.id}`;
            const attempts = await redis.get(lockoutKey);
            if (attempts && parseInt(attempts, 10) >= 5) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "Account locked due to 5 consecutive failed login attempts. Please try again in 30 minutes.",
                });
            }

            // Verify password
            const valid = await verifyPassword(user.passwordHash, input.password);
            if (!valid) {
                // Increment failed attempts
                const currentAttempts = await redis.incr(lockoutKey);
                if (currentAttempts === 1) {
                    await redis.expire(lockoutKey, 30 * 60); // 30 minutes window
                }

                await auditLog(ctx, "AUTH_LOGIN_FAILED", {
                    entityType: "user",
                    extra: { serviceNumber: input.serviceNumber, reason: "invalid_password", attempt: currentAttempts },
                });

                if (currentAttempts >= 5) {
                    // Lock for 30 minutes (1800s) after 5th failure
                    await redis.expire(lockoutKey, 1800);
                }

                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: "Invalid credentials. Service number or password is incorrect.",
                });
            }

            // Reset lockout on success
            await redis.del(lockoutKey);

            // Generate tokens
            const tokens = await generateTokens(user, ctx.ip);

            // Update last sign-in
            await db.update(users)
                .set({ lastSignedIn: new Date(), updatedAt: new Date() })
                .where(eq(users.id, user.id));

            // Audit log
            await auditLog(ctx, "AUTH_LOGIN_SUCCESS", {
                entityType: "user",
                entityId: user.id,
                extra: { serviceNumber: user.serviceNumber },
            });

            return {
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
                user: {
                    id: user.id,
                    name: user.name,
                    email: decryptPII(user.email) || user.email,
                    role: user.role,
                    serviceNumber: decryptPII(user.serviceNumber) || user.serviceNumber,
                    rank: user.rank,
                    unit: user.unit,
                    phone: user.phone,
                },
            };
        }),

    // ─── Refresh Token ────────────────────────────────────────────────────────
    refresh: publicProcedure
        .input(z.object({
            refreshToken: z.string().min(1),
        }))
        .mutation(async ({ input, ctx }) => {
            const payload = await verifyRefreshToken(input.refreshToken);
            if (!payload) {
                throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid or expired refresh token." });
            }

            // Validate session still exists
            const session = await getSession(payload.sid);
            if (!session) {
                throw new TRPCError({ code: "UNAUTHORIZED", message: "Session expired. Please sign in again." });
            }

            // Revoke old session
            await revokeSession(payload.sid);

            // Get fresh user data
            const user = await db.query.users.findFirst({
                where: eq(users.id, payload.sub),
            });
            if (!user || user.status === 'denied') { // tolerate legacy status defaults
                throw new TRPCError({ code: "UNAUTHORIZED", message: "Account not found or deactivated." });
            }

            // Generate new tokens (rotates session)
            const tokens = await generateTokens(user, ctx.ip);

            return {
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
            };
        }),

    // ─── Setup Password (First Time Activation) ──────────────────────────────
    setupPassword: publicProcedure
        .input(z.object({
            token: z.string().min(10, "Invalid activation token"),
            password: stigPasswordSchema,
        }))
        .mutation(async ({ input, ctx }) => {
            // Find user by token
            const user = await db.query.users.findFirst({
                where: eq(users.activationToken, input.token),
            });

            if (!user || user.status !== 'active') {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: "Invalid or expired activation link.",
                });
            }

            // Check if token expired
            if (!user.activationTokenExpiresAt || user.activationTokenExpiresAt < new Date()) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: "Activation link has expired. Please contact an Administrator.",
                });
            }

            const passwordHash = await hashPassword(input.password);

            // Update user
            await db.update(users)
                .set({
                    passwordHash,
                    activationToken: null,
                    activationTokenExpiresAt: null,
                    updatedAt: new Date()
                })
                .where(eq(users.id, user.id));

            await auditLog(ctx, "USER_PASSWORD_SETUP", {
                entityType: "user",
                entityId: user.id,
            });

            return { success: true, message: "Password setup successfully. You can now login." };
        }),

    // ─── Logout ───────────────────────────────────────────────────────────────
    logout: protectedProcedure.mutation(async ({ ctx }) => {
        await revokeSession(ctx.session.id);
        await auditLog(ctx, "AUTH_LOGOUT", {
            entityType: "user",
            entityId: ctx.session.userId,
        });
        return { success: true };
    }),

    // ─── Get Current User ─────────────────────────────────────────────────────
    me: protectedProcedure.query(async ({ ctx }) => {
        const user = await db.query.users.findFirst({
            where: eq(users.id, ctx.session.userId),
        });
        if (!user) {
            throw new TRPCError({ code: "NOT_FOUND", message: "User not found." });
        }
        return {
            id: user.id,
            name: user.name,
            email: decryptPII(user.email) || user.email,
            role: user.role,
            serviceNumber: decryptPII(user.serviceNumber) || user.serviceNumber,
            rank: user.rank,
            unit: user.unit,
            phone: user.phone,
        };
    }),
});

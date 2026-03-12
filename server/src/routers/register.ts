import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure } from "../trpc.js";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { encryptPII } from "../lib/crypto.js";
import { redis } from "../lib/redis.js";

const stigPasswordSchema = z.string()
    .min(12, "Password must be at least 12 characters (STIG compliance)")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{12,}$/, "Password must contain uppercase, lowercase, number, and special character");

export const registerRouter = router({
    submit: publicProcedure
        .input(z.object({
            name: z.string().min(1, "Name is required"),
            email: z.string()
                .email("Invalid email format")
                .regex(/^.*@(army|navy|airforce|marines)\.mil$|.*\.gov$/, "Must be a valid .mil or .gov email address"),
            serviceNumber: z.string().min(1, "Service number is required"),
            rank: z.string().min(1, "Rank is required"),
            unit: z.string().min(1, "Unit is required"),
            role: z.enum(["officer", "gate_personnel", "admin"]).default("officer"),
        }))
        .mutation(async ({ input, ctx }) => {
            // Rate Limit Check (3 per IP per hour)
            const rateLimitKey = `reg:${ctx.ip}`;
            const regCountStr = await redis.get(rateLimitKey);
            const regCount = regCountStr ? parseInt(regCountStr, 10) : 0;

            if (regCount >= 3) {
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: "Maximum registration requests (3/hour) exceeded. Please try again later.",
                });
            }

            // Check if service number already exists (encrypted)
            const encryptedServiceNo = encryptPII(input.serviceNumber)!;
            const existing = await db.query.users.findFirst({
                where: eq(users.serviceNumber, encryptedServiceNo)
            });

            if (existing) {
                throw new TRPCError({
                    code: "CONFLICT",
                    message: `Service number ${input.serviceNumber} is already registered.`,
                });
            }

            // Create user with 'pending' status. We do NOT generate a password yet
            // The password will be generated upon admin approval via secure token
            const [newUser] = await db.insert(users).values({
                name: input.name,
                email: encryptPII(input.email),
                serviceNumber: encryptedServiceNo,
                rank: input.rank,
                unit: input.unit,
                role: input.role,
                status: 'pending',
                createdByAdmin: false
            }).returning({ id: users.id });

            // Increment rate limit counter
            if (regCount === 0) {
                await redis.set(rateLimitKey, 1, "EX", 3600);
            } else {
                await redis.incr(rateLimitKey);
            }

            // [MOCK] In a production environment, this would trigger a Pub/Sub event
            // to email the Base Admin that a new registration is pending review.

            return {
                success: true,
                message: "Registration submitted successfully. Your account is pending Admin approval."
            };
        })
});

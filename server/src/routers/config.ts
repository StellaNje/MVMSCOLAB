// ─── System Configuration Router (In-Memory for now) ──────────────────────────────────
import { z } from "zod";
import { router, adminProcedure, auditLog } from "../trpc.js";

// Basic in-memory configuration store (in a real app, this goes to DB/Redis)
let systemConfig = {
    qrExpiryHours: 24,
    sessionTimeoutMinutes: 30,
    maxFailedLoginAttempts: 5,
    lockoutDurationMinutes: 15,
    requireAdminApprovalForContractors: true,
    strictIdMatching: false,
};

export const configRouter = router({
    // ─── Get Configuration ────────────────────────────────────────────────────
    get: adminProcedure.query(() => {
        return systemConfig;
    }),

    // ─── Update Configuration ─────────────────────────────────────────────────
    update: adminProcedure
        .input(z.object({
            qrExpiryHours: z.number().min(1).max(168).optional(),
            sessionTimeoutMinutes: z.number().min(5).max(1440).optional(),
            maxFailedLoginAttempts: z.number().min(3).max(10).optional(),
            lockoutDurationMinutes: z.number().min(5).max(1440).optional(),
            requireAdminApprovalForContractors: z.boolean().optional(),
            strictIdMatching: z.boolean().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            const oldConfig = { ...systemConfig };
            systemConfig = { ...systemConfig, ...input };

            await auditLog(ctx, "SYSTEM_CONFIG_UPDATED", {
                entityType: "system_config",
                entityId: 1,
                extra: { oldConfig, newConfig: systemConfig },
            });

            return systemConfig;
        }),
});

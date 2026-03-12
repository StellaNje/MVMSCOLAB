// ─── Notifications Router ─────────────────────────────────────────────────────
import { z } from "zod";
import { eq, and, desc, sql } from "drizzle-orm";
import { router, protectedProcedure } from "../trpc.js";
import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";

export const notificationsRouter = router({
    // ─── List My Notifications ────────────────────────────────────────────────
    list: protectedProcedure
        .input(z.object({
            limit: z.number().min(1).max(50).default(20),
        }).optional())
        .query(async ({ ctx, input }) => {
            return db.query.notifications.findMany({
                where: eq(notifications.recipientId, ctx.session.userId),
                orderBy: desc(notifications.createdAt),
                limit: input?.limit ?? 20,
            });
        }),

    // ─── Unread Count ─────────────────────────────────────────────────────────
    unreadCount: protectedProcedure.query(async ({ ctx }) => {
        const [result] = await db.select({
            count: sql<number>`count(*)::int`,
        })
            .from(notifications)
            .where(and(
                eq(notifications.recipientId, ctx.session.userId),
                eq(notifications.read, false),
            ));
        return result?.count ?? 0;
    }),

    // ─── Mark as Read ─────────────────────────────────────────────────────────
    markRead: protectedProcedure
        .input(z.object({ id: z.number() }))
        .mutation(async ({ input, ctx }) => {
            await db.update(notifications)
                .set({ read: true })
                .where(and(
                    eq(notifications.id, input.id),
                    eq(notifications.recipientId, ctx.session.userId),
                ));
            return { success: true };
        }),

    // ─── Mark All as Read ─────────────────────────────────────────────────────
    markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
        await db.update(notifications)
            .set({ read: true })
            .where(and(
                eq(notifications.recipientId, ctx.session.userId),
                eq(notifications.read, false),
            ));
        return { success: true };
    }),
});

// ─── Reports Router ───────────────────────────────────────────────────────────
import { z } from "zod";
import { desc, sql, eq } from "drizzle-orm";
import { router, adminProcedure, protectedProcedure } from "../trpc.js";
import { db } from "../db/index.js";
import { visits, contractorVisits, auditLogs } from "../db/schema.js";

export const reportsRouter = router({
    // ─── Daily Visitor Counts (last 30 days) ──────────────────────────────────
    dailyCounts: protectedProcedure
        .input(z.object({ days: z.number().min(1).max(90).default(30) }).optional())
        .query(async ({ input }) => {
            const days = input?.days ?? 30;
            // MySQL syntax for daily aggregation and conditional counting.
            // Using sql placeholder for the days interval to prevent injection.
            const result: any = await db.execute(sql`
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*)::int as count,
                    SUM(CASE WHEN status = 'checked_in' THEN 1 ELSE 0 END)::int as checked_in,
                    SUM(CASE WHEN status = 'checked_out' THEN 1 ELSE 0 END)::int as checked_out,
                    SUM(CASE WHEN status = 'denied' THEN 1 ELSE 0 END)::int as denied
                FROM visits
                WHERE created_at >= CURRENT_DATE - INTERVAL '1 day' * ${days}
                GROUP BY DATE(created_at)
                ORDER BY date ASC
            `);
            const rows = result.rows || result;
            return rows as Array<{ date: string; count: number; checked_in: number; checked_out: number; denied: number }>;
        }),

    // ─── Status Breakdown (for pie chart) ─────────────────────────────────────
    statusBreakdown: protectedProcedure
        .input(z.object({ days: z.number().min(1).max(90).default(30) }).optional())
        .query(async ({ input }) => {
            const days = input?.days ?? 30;
            const result: any = await db.execute(sql`
                SELECT 
                    status,
                    COUNT(*)::int as count
                FROM visits
                WHERE created_at >= CURRENT_DATE - INTERVAL '1 day' * ${days}
                GROUP BY status
                ORDER BY count DESC
            `);
            const rows = result.rows || result;
            return rows as Array<{ status: string; count: number }>;
        }),

    // ─── Gate Pass Stats (Admin) ──────────────────────────────────────────────
    gatePassStats: adminProcedure
        .input(z.object({ days: z.number().min(1).max(90).default(30) }).optional())
        .query(async ({ input }) => {
            const days = input?.days ?? 30;
            const result: any = await db.execute(sql`
                SELECT 
                    action,
                    COUNT(*)::int as count
                FROM audit_logs
                WHERE 
                    entity_type = 'gate_pass' 
                    AND created_at >= CURRENT_DATE - INTERVAL '1 day' * ${days}
                GROUP BY action
            `);
            const rows = result.rows || result;
            return rows as Array<{ action: string; count: number }>;
        }),

    // ─── Audit Logs (Admin only, paginated) ───────────────────────────────────
    auditLogs: adminProcedure
        .input(z.object({
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(50),
            action: z.string().optional(),
        }).optional())
        .query(async ({ input }) => {
            const page = input?.page ?? 1;
            const limit = input?.limit ?? 50;
            const offset = (page - 1) * limit;

            let whereClause;
            if (input?.action) {
                whereClause = eq(auditLogs.action, input.action);
            }

            const [data, countResult] = await Promise.all([
                db.query.auditLogs.findMany({
                    where: whereClause,
                    orderBy: desc(auditLogs.createdAt),
                    limit,
                    offset,
                }),
                db.select({ count: sql<number>`count(*)` })
                    .from(auditLogs)
                    .where(whereClause),
            ]);

            return {
                logs: data,
                total: Number(countResult[0]?.count ?? 0),
                page,
                limit,
            };
        }),
});

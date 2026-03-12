// ─── tRPC Initialization + Middleware ──────────────────────────────────────────
import { initTRPC, TRPCError } from "@trpc/server";
import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import superjson from "superjson";
import { verifyAccessToken, getSession, type SessionData, type JWTPayload } from "./lib/auth.js";
import { db } from "./db/index.js";
import { auditLogs } from "./db/schema.js";

// ─── Context ──────────────────────────────────────────────────────────────────

export interface Context {
    session: (SessionData & { id: string }) | null;
    jwt: JWTPayload | null;
    ip: string;
    db: typeof db;
}

export async function createContext({ req }: CreateFastifyContextOptions): Promise<Context> {
    let session: (SessionData & { id: string }) | null = null;
    let jwt: JWTPayload | null = null;

    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
        const token = authHeader.slice(7);
        const payload = await verifyAccessToken(token);
        if (payload) {
            jwt = payload;
            const sessionData = await getSession(payload.sid);
            if (sessionData) {
                session = { ...sessionData, id: payload.sid };
            }
        }
    }

    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim()
        ?? req.socket.remoteAddress
        ?? "unknown";

    return { session, jwt, ip, db };
}

// ─── tRPC Init ────────────────────────────────────────────────────────────────
import DOMPurify from "isomorphic-dompurify";

const t = initTRPC.context<Context>().create({
    transformer: superjson,
    errorFormatter({ shape }) {
        return shape;
    },
});

export const router = t.router;
export const publicProcedure = t.procedure;
export const middleware = t.middleware;

// ─── Global XSS Sanitization Middleware ───────────────────────────────────────
const sanitizeObj = (obj: any): any => {
    if (typeof obj === "string") return DOMPurify.sanitize(obj);
    if (Array.isArray(obj)) return obj.map(sanitizeObj);
    if (obj !== null && typeof obj === "object") {
        const newObj: any = {};
        for (const [key, value] of Object.entries(obj)) {
            newObj[key] = sanitizeObj(value);
        }
        return newObj;
    }
    return obj;
};

const xssSanitizer = middleware(async ({ next, rawInput }) => {
    // We sanitize the raw input before it reaches the Zod parser or the resolver
    const sanitizedInput = sanitizeObj(rawInput);
    return next({ rawInput: sanitizedInput });
});

// ─── Authentication Middleware ─────────────────────────────────────────────────

const isAuthenticated = middleware(async ({ ctx, next }) => {
    if (!ctx.session) {
        throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Authentication required. Please sign in.",
        });
    }

    // IP BINDING VALIDATION (Anti-Session Hijacking)
    if (ctx.session.ipAddress && ctx.ip !== "unknown" && ctx.session.ipAddress !== ctx.ip) {
        throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Session IP address mismatch. Please sign in again.",
        });
    }

    return next({
        ctx: {
            ...ctx,
            session: ctx.session,
            jwt: ctx.jwt!,
        },
    });
});

export const protectedProcedure = t.procedure.use(xssSanitizer).use(isAuthenticated);

// ─── Role-Based Access Control (RBAC) ─────────────────────────────────────────

type UserRole = "admin" | "officer" | "gate_personnel";

export function requireRole(...roles: UserRole[]) {
    return middleware(async ({ ctx, next }) => {
        if (!ctx.session) {
            throw new TRPCError({
                code: "UNAUTHORIZED",
                message: "Authentication required.",
            });
        }
        if (!roles.includes(ctx.session.role as UserRole)) {
            throw new TRPCError({
                code: "FORBIDDEN",
                message: `Insufficient clearance. Required role: ${roles.join(" or ")}`,
            });
        }
        return next({
            ctx: {
                ...ctx,
                session: ctx.session,
                jwt: ctx.jwt!,
            },
        });
    });
}

export const adminProcedure = protectedProcedure.use(requireRole("admin"));
export const officerProcedure = protectedProcedure.use(requireRole("admin", "officer"));
export const gateProcedure = protectedProcedure.use(requireRole("admin", "gate_personnel"));
export const gateOrOfficerProcedure = protectedProcedure.use(requireRole("admin", "officer", "gate_personnel"));

// ─── Audit Logging Helper ─────────────────────────────────────────────────────

export async function auditLog(
    ctx: Context,
    action: string,
    details?: {
        entityType?: string;
        entityId?: number;
        extra?: Record<string, unknown>;
    },
) {
    await db.insert(auditLogs).values({
        userId: ctx.session?.userId ?? null,
        userName: ctx.session?.name ?? null,
        action,
        entityType: details?.entityType ?? null,
        entityId: details?.entityId ?? null,
        details: details?.extra ? JSON.stringify(details.extra) : null,
        ipAddress: ctx.ip,
    });
}

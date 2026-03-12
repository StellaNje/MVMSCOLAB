// ─── JWT & Session Management ─────────────────────────────────────────────────
import * as jose from "jose";
import { randomUUID } from "crypto";
import { redis } from "./redis.js";
import { env } from "./env.js";
import type { User } from "../db/schema.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface JWTPayload {
    sub: number;           // user.id
    sid: string;           // session ID in Redis
    role: "admin" | "officer" | "gate_personnel";
    unit: string | null;
    serviceNumber: string | null;
}

export interface SessionData {
    userId: number;
    name: string;
    role: "admin" | "officer" | "gate_personnel";
    unit: string | null;
    serviceNumber: string | null;
    rank: string | null;
    email: string | null;
    createdAt: string;      // ISO date
    ipAddress: string;
}

// ─── Secrets ──────────────────────────────────────────────────────────────────

const accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshSecret = new TextEncoder().encode(env.JWT_REFRESH_SECRET);

// ─── Token Generation ─────────────────────────────────────────────────────────

export async function generateTokens(user: User, ipAddress: string) {
    const sessionId = randomUUID();

    // Store session in Redis (expires in 4 hours — matches refresh token)
    const sessionData: SessionData = {
        userId: user.id,
        name: user.name ?? "Unknown",
        role: user.role,
        unit: user.unit ?? null,
        serviceNumber: user.serviceNumber ?? null,
        rank: user.rank ?? null,
        email: user.email ?? null,
        createdAt: new Date().toISOString(),
        ipAddress,
    };

    await redis.set(
        `session:${sessionId}`,
        JSON.stringify(sessionData),
        "EX",
        4 * 60 * 60, // 4 hours
    );

    // Access token (15 minutes)
    const accessToken = await new jose.SignJWT({
        sub: user.id,
        sid: sessionId,
        role: user.role,
        unit: user.unit ?? null,
        serviceNumber: user.serviceNumber ?? null,
    } satisfies JWTPayload as unknown as jose.JWTPayload)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(env.JWT_ACCESS_EXPIRES)
        .sign(accessSecret);

    // Refresh token (4 hours)
    const refreshToken = await new jose.SignJWT({
        sub: user.id,
        sid: sessionId,
    } as unknown as jose.JWTPayload)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(env.JWT_REFRESH_EXPIRES)
        .sign(refreshSecret);

    return { accessToken, refreshToken, sessionId };
}

// ─── Token Verification ───────────────────────────────────────────────────────

export async function verifyAccessToken(token: string): Promise<JWTPayload | null> {
    try {
        const { payload } = await jose.jwtVerify(token, accessSecret);
        return payload as unknown as JWTPayload;
    } catch {
        return null;
    }
}

export async function verifyRefreshToken(token: string): Promise<{ sub: number; sid: string } | null> {
    try {
        const { payload } = await jose.jwtVerify(token, refreshSecret);
        return payload as unknown as { sub: number; sid: string };
    } catch {
        return null;
    }
}

// ─── Session Operations ───────────────────────────────────────────────────────

export async function getSession(sessionId: string): Promise<SessionData | null> {
    const raw = await redis.get(`session:${sessionId}`);
    if (!raw) return null;
    return JSON.parse(raw) as SessionData;
}

export async function revokeSession(sessionId: string): Promise<void> {
    await redis.del(`session:${sessionId}`);
}

export async function revokeAllUserSessions(userId: number): Promise<void> {
    // Scan for all sessions for this user
    let cursor = "0";
    do {
        const [nextCursor, keys] = await redis.scan(cursor, "MATCH", "session:*", "COUNT", 100);
        cursor = nextCursor;
        for (const key of keys) {
            const raw = await redis.get(key);
            if (raw) {
                const session = JSON.parse(raw) as SessionData;
                if (session.userId === userId) {
                    await redis.del(key);
                }
            }
        }
    } while (cursor !== "0");
}

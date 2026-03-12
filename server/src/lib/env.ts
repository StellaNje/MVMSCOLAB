// ─── MVMS Environment Configuration ──────────────────────────────────────────
import "dotenv/config";

function required(name: string): string {
    const val = process.env[name];
    if (!val) throw new Error(`Missing required env var: ${name}`);
    return val;
}

export const env = {
    // Database
    DATABASE_URL: required("DATABASE_URL"),

    // Redis
    REDIS_URL: required("REDIS_URL"),

    // JWT
    JWT_ACCESS_SECRET: required("JWT_ACCESS_SECRET"),
    JWT_REFRESH_SECRET: required("JWT_REFRESH_SECRET"),
    JWT_ACCESS_EXPIRES: "15m",
    JWT_REFRESH_EXPIRES: "4h",

    // Server
    PORT: parseInt(process.env.PORT ?? "3001", 10),
    HOST: process.env.HOST ?? "0.0.0.0",
    NODE_ENV: process.env.NODE_ENV ?? "development",

    // CORS
    CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:5174",

    // VAPID
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY ?? "",
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY ?? "",
    VAPID_EMAIL: process.env.VAPID_EMAIL ?? "mailto:admin@kdf.mil.ke",
} as const;

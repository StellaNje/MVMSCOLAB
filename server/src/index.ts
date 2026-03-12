// ─── MVMS Backend Server Entry Point ──────────────────────────────────────────
import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import { appRouter } from "./routers/index.js";
import { createContext } from "./trpc.js";
import { env } from "./lib/env.js";
import { redis } from "./lib/redis.js";
import { db } from "./db/index.js";
import { sql } from "drizzle-orm";

async function main() {
    const server = Fastify({
        logger: {
            level: env.NODE_ENV === "production" ? "warn" : "info",
            transport: env.NODE_ENV !== "production" ? {
                target: "pino-pretty",
                options: { colorize: true, translateTime: "HH:MM:ss" },
            } : undefined,
        },
        maxParamLength: 5000,
    });

    // ─── CORS ───────────────────────────────────────────────────────────────
    await server.register(cors, {
        origin: env.CORS_ORIGIN,
        credentials: true,
    });

    // ─── Rate Limiting ──────────────────────────────────────────────────────
    await server.register(rateLimit, {
        max: 200,
        timeWindow: "1 minute",
        redis: redis,
    });

    // ─── Swagger / OpenAPI ──────────────────────────────────────────────────
    await server.register(swagger, {
        openapi: {
            info: {
                title: 'MVMS API',
                description: 'Military Visitor Management System API Documentation',
                version: '1.0.0'
            },
            components: {
                securitySchemes: {
                    bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
                }
            }
        }
    });

    await server.register(swaggerUI, {
        routePrefix: '/docs',
        uiConfig: { docExpansion: 'list', deepLinking: false }
    });

    // ─── tRPC ───────────────────────────────────────────────────────────────
    await server.register(fastifyTRPCPlugin, {
        prefix: "/trpc",
        trpcOptions: {
            router: appRouter,
            createContext,
        },
    });

    // ─── Health / Readiness Check ───────────────────────────────────────────
    server.get("/health", async (request, reply) => {
        try {
            await db.execute(sql`SELECT 1`);
            await redis.ping();
            return {
                status: "ok",
                timestamp: new Date().toISOString(),
                service: "MVMS Backend",
                version: "1.0.0",
                database: "connected",
                redis: "connected"
            };
        } catch (error) {
            reply.code(503).send({
                status: "error",
                message: "Service Dependencies Unavailable",
                timestamp: new Date().toISOString()
            });
        }
    });

    // ─── Connect Redis ──────────────────────────────────────────────────────
    await redis.connect();

    // ─── Start Server ───────────────────────────────────────────────────────
    try {
        await server.listen({ port: env.PORT, host: env.HOST });
        console.log(`\n╔══════════════════════════════════════════════╗`);
        console.log(`║   MVMS Backend Server                        ║`);
        console.log(`║   Military Visitor Management System          ║`);
        console.log(`╠══════════════════════════════════════════════╣`);
        console.log(`║   Address:  http://${env.HOST}:${env.PORT}             ║`);
        console.log(`║   tRPC:     http://${env.HOST}:${env.PORT}/trpc        ║`);
        console.log(`║   Docs:     http://${env.HOST}:${env.PORT}/docs        ║`);
        console.log(`║   Health:   http://${env.HOST}:${env.PORT}/health      ║`);
        console.log(`║   Mode:     ${env.NODE_ENV.padEnd(33)}║`);
        console.log(`╚══════════════════════════════════════════════╝\n`);
    } catch (err) {
        server.log.error(err);
        process.exit(1);
    }
}

main();

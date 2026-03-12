// ─── Database Seed Script ─────────────────────────────────────────────────────
// Creates demo users for all 3 roles. Run: npm run db:seed
import "dotenv/config";
import { db } from "./index.js";
import { users } from "./schema.js";
import { hashPassword } from "../lib/password.js";
import { eq } from "drizzle-orm";

async function seed() {
    console.log("🌱 Seeding database...\n");

    const demoUsers = [
        {
            name: "Colonel Ochieng (Admin)",
            serviceNumber: "KA00001",
            password: "Admin@2026!",
            role: "admin" as const,
            rank: "Colonel",
            unit: "HQ Command",
            phone: "+254700000001",
            email: "admin@kdf.mil.ke",
        },
        {
            name: "Major Wanjiku",
            serviceNumber: "KA00002",
            password: "Officer@2026!",
            role: "officer" as const,
            rank: "Major",
            unit: "Alpha Company",
            phone: "+254700000002",
            email: "wanjiku@kdf.mil.ke",
        },
        {
            name: "Corporal Mutua (Gate 1)",
            serviceNumber: "KA00003",
            password: "Gate@2026!",
            role: "gate_personnel" as const,
            rank: "Corporal",
            unit: "Gate Security",
            phone: "+254700000003",
            email: "gate1@kdf.mil.ke",
        },
        {
            name: "Captain Kipchoge",
            serviceNumber: "KA00004",
            password: "Officer@2026!",
            role: "officer" as const,
            rank: "Captain",
            unit: "Bravo Company",
            phone: "+254700000004",
            email: "kipchoge@kdf.mil.ke",
        },
        {
            name: "Sergeant Achieng (Gate 2)",
            serviceNumber: "KA00005",
            password: "Gate@2026!",
            role: "gate_personnel" as const,
            rank: "Sergeant",
            unit: "Gate Security",
            phone: "+254700000005",
            email: "gate2@kdf.mil.ke",
        },
    ];

    for (const u of demoUsers) {
        // Check if already exists
        const existing = await db.query.users.findFirst({
            where: eq(users.serviceNumber, u.serviceNumber),
        });

        if (existing) {
            console.log(`  ⏭  ${u.name} (${u.serviceNumber}) — already exists, skipping`);
            continue;
        }

        const passwordHash = await hashPassword(u.password);
        await db.insert(users).values({
            name: u.name,
            serviceNumber: u.serviceNumber,
            passwordHash,
            role: u.role,
            rank: u.rank,
            unit: u.unit,
            phone: u.phone,
            email: u.email,
        });

        console.log(`  ✅ ${u.name} (${u.serviceNumber}) — role: ${u.role}`);
    }

    console.log("\n✅ Seed complete!\n");
    console.log("── Demo Credentials ──────────────────────────────");
    console.log("  Admin:    KA00001 / Admin@2026!");
    console.log("  Officer:  KA00002 / Officer@2026!");
    console.log("  Gate:     KA00003 / Gate@2026!");
    console.log("──────────────────────────────────────────────────");

    process.exit(0);
}

seed().catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
});

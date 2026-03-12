// ─── QR Registration Router (PUBLIC — No Auth Required) ───────────────────────
import { z } from "zod";
import { eq } from "drizzle-orm";
import { router, publicProcedure, auditLog } from "../trpc.js";
import { db } from "../db/index.js";
import { users, preRegistrations, notifications } from "../db/schema.js";

export const qrRegisterRouter = router({
    // ─── Public Officer List (safe fields only) ───────────────────────────────
    officers: publicProcedure.query(async () => {
        return db.query.users.findMany({
            where: eq(users.active, true),
            columns: {
                id: true,
                name: true,
                serviceNumber: true,
                rank: true,
                unit: true,
            },
            orderBy: (users, { asc }) => [asc(users.name)],
        });
    }),

    // ─── Submit QR Pre-Registration ───────────────────────────────────────────
    submit: publicProcedure
        .input(z.object({
            visitorName: z.string().min(2, "Full name is required"),
            visitorIdNumber: z.string().min(1, "ID number is required"),
            visitorMobile: z.string().min(6, "Mobile number is required"),
            visitorOrganization: z.string().optional(),
            vehicleRegNumber: z.string().optional(),
            purpose: z.string().min(3, "Purpose of visit is required"),
            expectedDate: z.string().min(1, "Expected date is required"),
            expectedTimeFrom: z.string().optional(),
            expectedTimeTo: z.string().optional(),
            officerId: z.number().min(1, "Please select the officer you are visiting"),
            notes: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
            // Get officer details for denormalization
            const officer = await db.query.users.findFirst({
                where: eq(users.id, input.officerId),
            });

            if (!officer) {
                throw new Error("Selected officer not found.");
            }

            const [preReg] = await db.insert(preRegistrations).values({
                officerId: input.officerId,
                officerName: officer.name,
                officerServiceNumber: officer.serviceNumber,
                officerRank: officer.rank,
                visitorName: input.visitorName,
                visitorIdNumber: input.visitorIdNumber,
                visitorMobile: input.visitorMobile,
                visitorOrganization: input.visitorOrganization ?? null,
                vehicleRegNumber: input.vehicleRegNumber ?? null,
                purpose: input.purpose,
                expectedDate: new Date(input.expectedDate),
                expectedTimeFrom: input.expectedTimeFrom ?? null,
                expectedTimeTo: input.expectedTimeTo ?? null,
                status: "pending",
                notes: input.notes ?? null,
            }).returning();

            // Notify the host officer
            await db.insert(notifications).values({
                recipientId: input.officerId,
                type: "pre_registration",
                title: "Visitor Pre-Registered (QR)",
                message: `${input.visitorName} has been pre-registered via QR code to visit you on ${input.expectedDate}.`,
                relatedPreRegId: preReg!.id,
            });

            // Notify all gate personnel
            const gatePersonnel = await db.query.users.findMany({
                where: eq(users.role, "gate_personnel"),
            });
            if (gatePersonnel.length > 0) {
                await db.insert(notifications).values(
                    gatePersonnel.map((guard) => ({
                        recipientId: guard.id,
                        recipientRole: "gate_personnel" as const,
                        type: "pre_registration" as const,
                        title: "QR Pre-Registration",
                        message: `${input.visitorName} has been pre-registered (QR) to visit ${officer.rank ?? ""} ${officer.name}. Expected: ${input.expectedDate}.`,
                        relatedPreRegId: preReg!.id,
                    }))
                );
            }

            await auditLog(ctx, "QR_PRE_REGISTRATION_SUBMITTED", {
                entityType: "pre_registration",
                entityId: preReg!.id,
                extra: {
                    visitorName: input.visitorName,
                    officerName: officer.name,
                    source: "qr_public_form",
                },
            });

            return { success: true, id: preReg!.id };
        }),
});

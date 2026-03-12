// ─── App Router (combines all routers) ────────────────────────────────────────
import { router } from "../trpc.js";
import { authRouter } from "./auth.js";
import { registerRouter } from "./register.js";
import { usersRouter } from "./users.js";
import { visitorsRouter } from "./visitors.js";
import { visitsRouter } from "./visits.js";
import { preRegistrationsRouter } from "./preRegistrations.js";
import { qrRegisterRouter } from "./qrRegister.js";
import { gatePassRouter } from "./gatePass.js";
import { notificationsRouter } from "./notifications.js";
import { watchlistRouter } from "./watchlist.js";
import { contractorsRouter } from "./contractors.js";
import { contractsRouter } from "./contracts.js";
import { contractorVisitsRouter } from "./contractorVisits.js";
import { ocrRouter } from "./ocr.js";
import { reportsRouter } from "./reports.js";
import { configRouter } from "./config.js";

export const appRouter = router({
    // Phase 1: Foundation
    auth: authRouter,
    register: registerRouter,
    users: usersRouter,

    // Phase 2: Core Visitor Flow
    visitors: visitorsRouter,
    visits: visitsRouter,
    preRegistrations: preRegistrationsRouter,
    qrRegister: qrRegisterRouter,
    gatePass: gatePassRouter,
    notifications: notificationsRouter,

    // Phase 3: Security & Contractors
    watchlist: watchlistRouter,
    contractors: contractorsRouter,
    contracts: contractsRouter,
    contractorVisits: contractorVisitsRouter,
    ocr: ocrRouter,

    // Phase 4: Reports
    reports: reportsRouter,

    // System Config
    config: configRouter,
});

export type AppRouter = typeof appRouter;

/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * AppRouter type — imported from the backend server.
 * 
 * The direct import might fail if tRPC versions differ between
 * frontend and backend. In that case, we use the inferred type approach.
 */
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

// Direct import of the real router type from the backend
type AppRouter = import("../../server/src/routers/index.js").AppRouter;

export type { AppRouter };

// Helper types for getting input/output types from any procedure
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

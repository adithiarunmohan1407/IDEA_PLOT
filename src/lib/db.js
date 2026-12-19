// ============================================================
// Prisma client singleton
// ------------------------------------------------------------
// Reuses the client across hot reloads in development so we
// never exhaust PostgreSQL connections.
// ============================================================
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__prisma = prisma;
}

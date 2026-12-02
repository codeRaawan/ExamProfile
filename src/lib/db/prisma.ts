import { Prisma, PrismaClient } from "@prisma/client";
import { assertDatabaseUrlConfigured, mapPrismaError } from "./errors";

declare global {
  var __examprofilePrisma: PrismaClient | undefined;
}

function createPrismaClient(): PrismaClient {
  assertDatabaseUrlConfigured();
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export function getPrismaClient(): PrismaClient {
  if (typeof window !== "undefined") {
    throw new Error("PrismaClient must never be instantiated in browser bundles.");
  }
  if (!globalThis.__examprofilePrisma) {
    globalThis.__examprofilePrisma = createPrismaClient();
  }
  return globalThis.__examprofilePrisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export async function withDatabaseTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  options?: { maxWait?: number; timeout?: number }
): Promise<T> {
  const client = getPrismaClient();
  try {
    return await client.$transaction(fn, {
      maxWait: options?.maxWait ?? 10000,
      timeout: options?.timeout ?? 60000,
    });
  } catch (error) {
    throw mapPrismaError(error);
  }
}

export async function verifyDatabaseConnection(): Promise<{
  ok: boolean;
  database: string;
  user: string;
  version: string;
}> {
  const client = getPrismaClient();
  const rows = await client.$queryRaw<
    Array<{ current_database: string; current_user: string; version: string }>
  >`SELECT current_database(), current_user, version()`;
  const row = rows[0];
  return {
    ok: Boolean(row),
    database: row?.current_database ?? "",
    user: row?.current_user ?? "",
    version: row?.version ?? "",
  };
}

import "dotenv/config";
import { bootstrapSuperAdminFromEnv } from "../src/lib/auth/bootstrap";
import { getPrismaClient } from "../src/lib/db/prisma";

bootstrapSuperAdminFromEnv()
  .then(async (result) => {
    console.log("Super Admin bootstrap result:", {
      created: result.created,
      userId: result.userId,
      email: result.email,
      role: result.role,
    });
    await getPrismaClient().$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("Super Admin bootstrap failed:", err instanceof Error ? err.message : err);
    await getPrismaClient().$disconnect();
    process.exit(1);
  });

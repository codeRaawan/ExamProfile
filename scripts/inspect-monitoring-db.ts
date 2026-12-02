import "dotenv/config";
import { getPrismaClient } from "../src/lib/db/prisma";

async function main() {
  const prisma = getPrismaClient();
  const [monitored, officialSources, events, checkLogs] = await Promise.all([
    prisma.monitoredOfficialSource.findMany({
      orderBy: { createdAt: "asc" },
    }),
    prisma.officialSource.findMany({
      take: 25,
      orderBy: { id: "asc" },
    }),
    prisma.officialRecruitmentEvent.count(),
    prisma.sourceCheckLog.count(),
  ]);
  console.log("MonitoredOfficialSource count:", monitored.length);
  console.log(JSON.stringify(monitored, null, 2));
  console.log("OfficialSource count:", officialSources.length);
  console.log(JSON.stringify(officialSources.slice(0, 10), null, 2));
  console.log("OfficialRecruitmentEvent count:", events);
  console.log("SourceCheckLog count:", checkLogs);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await getPrismaClient().$disconnect();
  process.exit(1);
});

import { prisma } from "../src/lib/db/prisma";

async function main() {
  const rows = await prisma.recruitment.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      year: true,
      examinationId: true,
      totalVacancies: true,
      status: true,
      examination: {
        select: {
          name: true,
          slug: true,
          organization: {
            select: { shortName: true },
          },
        },
      },
    },
    orderBy: { id: "asc" },
  });
  console.log(JSON.stringify(rows, null, 2));
  console.log("COUNT:", rows.length);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

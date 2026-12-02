/** Confirms the three CHECK constraints from prisma/sql/check-constraints.sql exist in the database. */
import "dotenv/config";
import { db } from "@/lib/db";

const EXPECTED = [
  "FollowUpQuestion_exactly_one_parent_chk",
  "StudyProgress_confidence_range_chk",
  "ArchitectureDecision_chosen_in_options_chk",
];

async function main() {
  const rows = await db().$queryRaw<{ conname: string }[]>`SELECT conname FROM pg_constraint WHERE contype = 'c'`;
  const found = new Set(rows.map((r) => r.conname));
  for (const name of EXPECTED) {
    const ok = found.has(name);
    console.log(`${ok ? "✔" : "✖"} ${name}`);
    if (!ok) process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db().$disconnect());

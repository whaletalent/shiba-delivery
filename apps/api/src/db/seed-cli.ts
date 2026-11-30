import { createDb } from "./client";
import { seed } from "./seed";

const { db, migrate, close } = await createDb(process.env.DATABASE_URL);
try {
  await migrate();
  await seed(db);
  console.log("Seed complete");
} finally {
  await close();
}

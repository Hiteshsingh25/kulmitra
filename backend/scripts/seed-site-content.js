import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { SiteContent } from "../src/models/SiteContent.js";
import { DEFAULT_SITE_CONTENT } from "../src/modules/site-content/site-content.routes.js";

async function main() {
  await connectDatabase();
  for (const [key, payload] of Object.entries(DEFAULT_SITE_CONTENT)) {
    await SiteContent.updateOne(
      { key },
      { $setOnInsert: { key, payload, isPublished: true } },
      { upsert: true }
    );
  }
  console.info("Ensured default KulMitra site content sections.");
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase();
  process.exit(1);
});

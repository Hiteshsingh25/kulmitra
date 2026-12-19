import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { ensurePropertyFormDefaults } from "../src/modules/property-form-config/property-form-config.routes.js";
import { ensureWebsiteDefaults } from "../src/modules/website/website.routes.js";

async function main() {
  await connectDatabase();
  await ensureWebsiteDefaults();
  await ensurePropertyFormDefaults();
  console.info(
    "Ensured WebsitePage, WebsiteSettings (migrating SiteContent if present), and PropertyFormConfig defaults."
  );
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase();
  process.exit(1);
});


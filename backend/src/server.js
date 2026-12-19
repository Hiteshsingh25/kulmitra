import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

async function start() {
  await connectDatabase();
  const app = createApp();
  app.listen(env.port, () => {
    console.info(`KulMitr backend listening on http://127.0.0.1:${env.port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start KulMitr backend:", err);
  process.exit(1);
});

import bcrypt from "bcryptjs";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { SuperAdmin } from "../src/models/SuperAdmin.js";
import { Session } from "../src/models/Session.js";

async function main() {
  const args = process.argv.slice(2);
  const resetMode = args.includes("--reset");
  const positional = args.filter((a) => a !== "--reset");

  const username = (process.env.ADMIN_INITIAL_USERNAME || positional[0] || "")
    .trim()
    .toLowerCase();
  const password = process.env.ADMIN_INITIAL_PASSWORD || positional[1] || "";

  if (!username || username.length < 3) {
    console.error(
      "Error: Provide ADMIN_INITIAL_USERNAME (min 3 chars) via env or CLI arg 1."
    );
    process.exit(1);
  }
  if (!password || password.length < 10) {
    console.error(
      "Error: Provide a strong ADMIN_INITIAL_PASSWORD (min 10 chars) via env or CLI arg 2."
    );
    process.exit(1);
  }

  await connectDatabase();

  const existing = await SuperAdmin.findOne({
    singletonKey: "SINGLE_SUPER_ADMIN",
  });
  const passwordHash = await bcrypt.hash(password, 12);

  if (existing) {
    if (!resetMode) {
      console.info(
        `Super Admin already exists (${existing.username}). Pass --reset to update credentials.`
      );
      await disconnectDatabase();
      return;
    }

    existing.username = username;
    existing.passwordHash = passwordHash;
    existing.isEnabled = true;
    await existing.save();

    await Session.updateMany(
      { subjectType: "admin", subjectId: existing._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    console.info(`Reset Super Admin credentials for: ${username}`);
    await disconnectDatabase();
    return;
  }

  await SuperAdmin.create({
    singletonKey: "SINGLE_SUPER_ADMIN",
    username,
    passwordHash,
    isEnabled: true,
  });

  console.info(`Provisioned single Super Admin account: ${username}`);
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error("Failed to provision Super Admin:", err.message);
  await disconnectDatabase();
  process.exit(1);
});

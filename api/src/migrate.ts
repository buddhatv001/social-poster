import { pool } from "./db/index.js";
import { SCHEMA_SQL } from "./db/schema.sql.js";
import bcrypt from "bcryptjs";
import { CONFIG } from "./config.js";
import { log } from "./log.js";

async function main() {
  log.info("Applying schema…");
  await pool.query(SCHEMA_SQL);
  log.info("Schema applied.");

  const exists = await pool.query("SELECT 1 FROM users WHERE username=$1", [
    CONFIG.adminUsername,
  ]);
  if (exists.rowCount === 0) {
    const hash = await bcrypt.hash(CONFIG.adminPassword, 10);
    await pool.query(
      "INSERT INTO users (username, password_hash, role) VALUES ($1, $2, 'admin')",
      [CONFIG.adminUsername, hash],
    );
    log.info(`Created initial admin user '${CONFIG.adminUsername}'.`);
  } else {
    log.info(`Admin user '${CONFIG.adminUsername}' already exists.`);
  }
  await pool.end();
}

main().catch((e) => {
  log.error("Migrate failed: " + (e?.message ?? String(e)));
  process.exit(1);
});

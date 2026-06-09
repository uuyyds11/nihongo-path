import mysql, { type Pool } from "mysql2/promise";
import { runMigrations } from "@/lib/db/migrations";
import { schemaStatements } from "@/lib/db/schema";
import { seedDatabase } from "@/lib/db/seed";

const globalForMySql = globalThis as typeof globalThis & {
  nihongoMySqlPool?: Pool;
  nihongoMySqlReady?: Promise<Pool>;
};

function getConfig() {
  const database = process.env.MYSQL_DATABASE ?? "nihongo_path";

  if (!/^[a-zA-Z0-9_]+$/.test(database)) {
    throw new Error("MYSQL_DATABASE may only contain letters, numbers, and underscores.");
  }

  return {
    host: process.env.MYSQL_HOST ?? "127.0.0.1",
    port: Number(process.env.MYSQL_PORT ?? "3306"),
    user: process.env.MYSQL_USER ?? "root",
    password: process.env.MYSQL_PASSWORD ?? "",
    database,
  };
}

async function initializeDatabase() {
  const config = getConfig();
  const adminConnection = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
  });

  let adminError: unknown;
  try {
    await adminConnection.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } catch (error) {
    adminError = error;
  }

  try {
    await adminConnection.end();
  } catch (error) {
    if (adminError === undefined) throw error;
  }
  if (adminError !== undefined) throw adminError;

  const existingPool = globalForMySql.nihongoMySqlPool;
  const createdPool = existingPool === undefined;
  const pool =
    existingPool ??
    mysql.createPool({
      ...config,
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 10,
      idleTimeout: 60_000,
      queueLimit: 0,
      charset: "utf8mb4",
    });

  globalForMySql.nihongoMySqlPool = pool;

  try {
    for (const statement of schemaStatements) {
      await pool.query(statement);
    }

    await runMigrations(pool);
    await seedDatabase(pool);
    return pool;
  } catch (error) {
    if (createdPool) {
      if (globalForMySql.nihongoMySqlPool === pool) {
        delete globalForMySql.nihongoMySqlPool;
      }
      try {
        await pool.end();
      } catch {
        // Preserve the initialization error that triggered pool cleanup.
      }
    }
    throw error;
  }
}

export function getDb(): Promise<Pool> {
  if (globalForMySql.nihongoMySqlReady !== undefined) {
    return globalForMySql.nihongoMySqlReady;
  }

  const ready = initializeDatabase();
  globalForMySql.nihongoMySqlReady = ready;
  void ready.catch(() => {
    if (globalForMySql.nihongoMySqlReady === ready) {
      delete globalForMySql.nihongoMySqlReady;
    }
  });
  return ready;
}

import type { Pool } from "mysql2/promise";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createConnection: vi.fn(),
  createPool: vi.fn(),
  runMigrations: vi.fn(),
  seedDatabase: vi.fn(),
}));

vi.mock("mysql2/promise", () => ({
  default: {
    createConnection: mocks.createConnection,
    createPool: mocks.createPool,
  },
}));

vi.mock("@/lib/db/migrations", () => ({
  runMigrations: mocks.runMigrations,
}));

vi.mock("@/lib/db/schema", () => ({
  schemaStatements: ["legacy schema"],
}));

vi.mock("@/lib/db/seed", () => ({
  seedDatabase: mocks.seedDatabase,
}));

type MySqlGlobals = typeof globalThis & {
  nihongoMySqlPool?: Pool;
  nihongoMySqlReady?: Promise<Pool>;
};

function createFakePool() {
  return {
    query: vi.fn().mockResolvedValue([[], []]),
    end: vi.fn().mockResolvedValue(undefined),
  } as unknown as Pool;
}

describe("getDb", () => {
  beforeEach(() => {
    vi.resetModules();
    const globals = globalThis as MySqlGlobals;
    delete globals.nihongoMySqlPool;
    delete globals.nihongoMySqlReady;
    mocks.createConnection.mockReset();
    mocks.createPool.mockReset();
    mocks.runMigrations.mockReset();
    mocks.seedDatabase.mockReset();
    mocks.createConnection.mockResolvedValue({
      query: vi.fn().mockResolvedValue([[], []]),
      end: vi.fn().mockResolvedValue(undefined),
    });
    mocks.seedDatabase.mockResolvedValue(undefined);
  });

  it("ends a newly created failed pool and retries initialization", async () => {
    const firstPool = createFakePool();
    const secondPool = createFakePool();
    const migrationError = new Error("temporary migration failure");
    vi.mocked(firstPool.end).mockRejectedValueOnce(new Error("pool cleanup failed"));
    mocks.createPool.mockReturnValueOnce(firstPool).mockReturnValueOnce(secondPool);
    mocks.runMigrations.mockRejectedValueOnce(migrationError).mockResolvedValueOnce(undefined);
    const { getDb } = await import("@/lib/db/pool");

    await expect(getDb()).rejects.toBe(migrationError);
    await expect(getDb()).resolves.toBe(secondPool);

    expect(firstPool.end).toHaveBeenCalledOnce();
    expect(secondPool.end).not.toHaveBeenCalled();
    expect(mocks.createPool).toHaveBeenCalledTimes(2);
  });

  it("keeps a pre-existing shared pool available for retry", async () => {
    const sharedPool = createFakePool();
    const migrationError = new Error("temporary migration failure");
    (globalThis as MySqlGlobals).nihongoMySqlPool = sharedPool;
    mocks.runMigrations.mockRejectedValueOnce(migrationError).mockResolvedValueOnce(undefined);
    const { getDb } = await import("@/lib/db/pool");

    await expect(getDb()).rejects.toBe(migrationError);
    await expect(getDb()).resolves.toBe(sharedPool);

    expect(sharedPool.end).not.toHaveBeenCalled();
    expect(mocks.createPool).not.toHaveBeenCalled();
  });
});

import type { Pool, PoolConnection } from "mysql2/promise";
import { describe, expect, it, vi } from "vitest";
import { learningCoreMigration } from "@/lib/db/migrations/20260605-learning-core";
import { MIGRATION_LOCK_NAME, migrations, runMigrations } from "@/lib/db/migrations";

function createPool(
  connection: Pick<PoolConnection, "query" | "execute" | "release" | "destroy">
) {
  return {
    query: vi.fn().mockResolvedValue([[], []]),
    getConnection: vi.fn().mockResolvedValue(connection),
  } as unknown as Pool;
}

describe("runMigrations", () => {
  it("acquires the advisory lock and records a pending migration after all DDL", async () => {
    const query = vi.fn().mockImplementation((sql: string) => {
      if (sql.includes("GET_LOCK")) return Promise.resolve([[{ acquired: 1 }], []]);
      if (sql.includes("RELEASE_LOCK")) return Promise.resolve([[{ released: 1 }], []]);
      return Promise.resolve([[], []]);
    });
    const execute = vi.fn().mockImplementation((sql: string) => {
      if (sql.includes("SELECT id FROM schema_migrations")) return Promise.resolve([[], []]);
      if (sql.includes("INSERT INTO schema_migrations")) return Promise.resolve([{ affectedRows: 1 }, []]);
      return Promise.resolve([[], []]);
    });
    const connection = {
      query,
      execute,
      release: vi.fn(),
      destroy: vi.fn(),
    } as unknown as Pick<PoolConnection, "query" | "execute" | "release" | "destroy">;
    const pool = createPool(connection);

    await runMigrations(pool);

    expect(query).toHaveBeenNthCalledWith(1, "SELECT GET_LOCK(?, 30) AS acquired", [
      MIGRATION_LOCK_NAME,
    ]);

    for (const migration of migrations) {
      const markerCallIndex = execute.mock.calls.findIndex(
        ([sql, params]) =>
          String(sql).includes("INSERT INTO schema_migrations") &&
          Array.isArray(params) &&
          params[0] === migration.id
      );
      expect(markerCallIndex).toBeGreaterThan(-1);
      const markerCallOrder = execute.mock.invocationCallOrder[markerCallIndex];

      for (const statement of migration.statements) {
        const ddlCallIndex = query.mock.calls.findIndex(([sql]) => sql === statement);
        expect(ddlCallIndex).toBeGreaterThan(-1);
        expect(query.mock.invocationCallOrder[ddlCallIndex]).toBeLessThan(markerCallOrder);
      }
    }
  });

  it("skips a migration that already has a marker", async () => {
    const connection = {
      query: vi
        .fn()
        .mockResolvedValueOnce([[{ acquired: 1 }], []])
        .mockResolvedValueOnce([[{ released: 1 }], []]),
      execute: vi.fn().mockImplementation((sql: string, params: unknown[]) => {
        if (sql.includes("SELECT id FROM schema_migrations")) {
          return Promise.resolve([[{ id: params[0] }], []]);
        }
        return Promise.resolve([[], []]);
      }),
      release: vi.fn(),
      destroy: vi.fn(),
    } as unknown as Pick<PoolConnection, "query" | "execute" | "release" | "destroy">;
    const pool = createPool(connection);

    await runMigrations(pool);

    for (const migration of migrations) {
      for (const statement of migration.statements) {
        expect(connection.query).not.toHaveBeenCalledWith(statement);
      }
    }
    expect(connection.execute).not.toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO schema_migrations"),
      expect.anything()
    );
    expect(connection.query).toHaveBeenLastCalledWith("SELECT RELEASE_LOCK(?) AS released", [
      MIGRATION_LOCK_NAME,
    ]);
    expect(connection.release).toHaveBeenCalledOnce();
    expect(connection.destroy).not.toHaveBeenCalled();
  });

  it("does not record a marker when a migration statement fails", async () => {
    const migrationError = new Error("DDL failed");
    const releaseError = new Error("release failed");
    const connection = {
      query: vi
        .fn()
        .mockResolvedValueOnce([[{ acquired: 1 }], []])
        .mockRejectedValueOnce(migrationError)
        .mockRejectedValueOnce(releaseError),
      execute: vi.fn().mockResolvedValueOnce([[], []]),
      release: vi.fn(),
      destroy: vi.fn(),
    } as unknown as Pick<PoolConnection, "query" | "execute" | "release" | "destroy">;
    const pool = createPool(connection);

    await expect(runMigrations(pool)).rejects.toBe(migrationError);

    expect(connection.query).toHaveBeenCalledWith(learningCoreMigration.statements[0]);
    expect(connection.execute).not.toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO schema_migrations"),
      expect.anything()
    );
    expect(connection.query).toHaveBeenLastCalledWith("SELECT RELEASE_LOCK(?) AS released", [
      MIGRATION_LOCK_NAME,
    ]);
    expect(connection.release).not.toHaveBeenCalled();
    expect(connection.destroy).toHaveBeenCalledOnce();
  });

  it("destroys the connection and surfaces a release-lock query failure", async () => {
    const releaseError = new Error("release lock query failed");
    const connection = {
      query: vi
        .fn()
        .mockResolvedValueOnce([[{ acquired: 1 }], []])
        .mockRejectedValueOnce(releaseError),
      execute: vi.fn().mockImplementation((sql: string, params: unknown[]) => {
        if (sql.includes("SELECT id FROM schema_migrations")) {
          return Promise.resolve([[{ id: params[0] }], []]);
        }
        return Promise.resolve([[], []]);
      }),
      release: vi.fn(),
      destroy: vi.fn(),
    } as unknown as Pick<PoolConnection, "query" | "execute" | "release" | "destroy">;

    await expect(runMigrations(createPool(connection))).rejects.toBe(releaseError);

    expect(connection.release).not.toHaveBeenCalled();
    expect(connection.destroy).toHaveBeenCalledOnce();
  });

  it("destroys the connection when MySQL reports the lock was not released", async () => {
    const connection = {
      query: vi
        .fn()
        .mockResolvedValueOnce([[{ acquired: 1 }], []])
        .mockResolvedValueOnce([[{ released: 0 }], []]),
      execute: vi.fn().mockImplementation((sql: string, params: unknown[]) => {
        if (sql.includes("SELECT id FROM schema_migrations")) {
          return Promise.resolve([[{ id: params[0] }], []]);
        }
        return Promise.resolve([[], []]);
      }),
      release: vi.fn(),
      destroy: vi.fn(),
    } as unknown as Pick<PoolConnection, "query" | "execute" | "release" | "destroy">;

    await expect(runMigrations(createPool(connection))).rejects.toThrow(
      "Could not release migration lock"
    );

    expect(connection.release).not.toHaveBeenCalled();
    expect(connection.destroy).toHaveBeenCalledOnce();
  });
});

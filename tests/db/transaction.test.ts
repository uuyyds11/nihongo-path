import type { Pool, PoolConnection } from "mysql2/promise";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
}));

vi.mock("@/lib/db/pool", () => ({
  getDb: mocks.getDb,
}));

type FakeConnection = PoolConnection & {
  calls: string[];
  beginTransaction: ReturnType<typeof vi.fn>;
  commit: ReturnType<typeof vi.fn>;
  rollback: ReturnType<typeof vi.fn>;
  release: ReturnType<typeof vi.fn>;
  destroy: ReturnType<typeof vi.fn>;
};

function createFakeConnection() {
  const calls: string[] = [];
  const connection = {
    calls,
    beginTransaction: vi.fn(async () => {
      calls.push("begin");
    }),
    commit: vi.fn(async () => {
      calls.push("commit");
    }),
    rollback: vi.fn(async () => {
      calls.push("rollback");
    }),
    release: vi.fn(() => {
      calls.push("release");
    }),
    destroy: vi.fn(() => {
      calls.push("destroy");
    }),
  } as unknown as FakeConnection;

  return connection;
}

function mockPoolWithConnection(connection: PoolConnection) {
  mocks.getDb.mockResolvedValue({
    getConnection: vi.fn(async () => connection),
  } as unknown as Pool);
}

describe("withTransaction", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.getDb.mockReset();
  });

  it("begins, runs work, commits, releases, and returns the result on success", async () => {
    const connection = createFakeConnection();
    mockPoolWithConnection(connection);
    const { withTransaction } = await import("@/lib/db/transaction");

    const result = await withTransaction(async (workConnection) => {
      connection.calls.push("work");
      expect(workConnection).toBe(connection);
      return "done";
    });

    expect(result).toBe("done");
    expect(connection.calls).toEqual(["begin", "work", "commit", "release"]);
    expect(connection.rollback).not.toHaveBeenCalled();
    expect(connection.destroy).not.toHaveBeenCalled();
  });

  it("rolls back, releases, and throws the original work error when work fails", async () => {
    const connection = createFakeConnection();
    const workError = new Error("work failed");
    mockPoolWithConnection(connection);
    const { withTransaction } = await import("@/lib/db/transaction");

    await expect(
      withTransaction(async () => {
        connection.calls.push("work");
        throw workError;
      })
    ).rejects.toBe(workError);

    expect(connection.calls).toEqual(["begin", "work", "rollback", "release"]);
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.destroy).not.toHaveBeenCalled();
  });

  it("rolls back, releases, and throws the original commit error when commit fails", async () => {
    const connection = createFakeConnection();
    const commitError = new Error("commit failed");
    connection.commit.mockImplementationOnce(async () => {
      connection.calls.push("commit");
      throw commitError;
    });
    mockPoolWithConnection(connection);
    const { withTransaction } = await import("@/lib/db/transaction");

    await expect(
      withTransaction(async () => {
        connection.calls.push("work");
        return "uncommitted";
      })
    ).rejects.toBe(commitError);

    expect(connection.calls).toEqual(["begin", "work", "commit", "rollback", "release"]);
    expect(connection.destroy).not.toHaveBeenCalled();
  });

  it("destroys without release and preserves the original error when rollback fails", async () => {
    const connection = createFakeConnection();
    const workError = new Error("work failed");
    const rollbackError = new Error("rollback failed");
    connection.rollback.mockImplementationOnce(async () => {
      connection.calls.push("rollback");
      throw rollbackError;
    });
    mockPoolWithConnection(connection);
    const { withTransaction } = await import("@/lib/db/transaction");

    await expect(
      withTransaction(async () => {
        connection.calls.push("work");
        throw workError;
      })
    ).rejects.toBe(workError);

    expect(connection.calls).toEqual(["begin", "work", "rollback", "destroy"]);
    expect(connection.release).not.toHaveBeenCalled();
    expect(connection.destroy).toHaveBeenCalledOnce();
  });
});

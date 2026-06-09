import type { PoolConnection } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";

export async function withTransaction<T>(
  work: (connection: PoolConnection) => Promise<T>
): Promise<T> {
  const db = await getDb();
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    connection.release();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
      connection.release();
    } catch {
      connection.destroy();
    }
    throw error;
  }
}

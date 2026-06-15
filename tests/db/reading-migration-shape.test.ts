import { describe, expect, it } from "vitest";
import { readingLabMigration } from "@/lib/db/migrations/20260615-reading-lab";
import { migrations } from "@/lib/db/migrations";

describe("reading lab migration", () => {
  it("creates documents, saved items, and the hidden personal topic", () => {
    const sql = readingLabMigration.statements.join("\n");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS reading_documents");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS reader_saved_items");
    expect(sql).toContain("reader_saved_items_unique");
    expect(sql).toContain("course-reader");
    expect(sql).toContain("topic-reader-personal");
  });

  it("is registered after the placement migration", () => {
    const readingIndex = migrations.findIndex(
      (migration) => migration.id === "20260615_reading_lab",
    );
    expect(migrations[readingIndex - 1]?.id).toBe(
      "20260615_placement_and_flexible_path",
    );
  });
});

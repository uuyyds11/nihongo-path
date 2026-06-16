export const outputLabMigration = {
  id: "20260616_output_lab",
  statements: [
    `CREATE TABLE IF NOT EXISTS output_progress (
      userId VARCHAR(191) NOT NULL,
      taskId VARCHAR(191) NOT NULL,
      level VARCHAR(16) NOT NULL,
      taskType VARCHAR(32) NOT NULL,
      sourceType VARCHAR(64) NOT NULL,
      sourceId VARCHAR(191) NOT NULL,
      practiceCount INT NOT NULL DEFAULT 0,
      completionCount INT NOT NULL DEFAULT 0,
      hintRevealCount INT NOT NULL DEFAULT 0,
      sampleRevealCount INT NOT NULL DEFAULT 0,
      lastSubmission TEXT,
      lastSelfRating VARCHAR(32),
      status VARCHAR(32) NOT NULL DEFAULT 'new',
      lastPracticedAt DATETIME(3),
      updatedAt DATETIME(3) NOT NULL,
      PRIMARY KEY (userId, taskId),
      KEY output_progress_user_status_idx (userId, status, lastPracticedAt),
      KEY output_progress_level_idx (userId, level, updatedAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS output_event_keys (
      idempotencyKey VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      taskId VARCHAR(191) NOT NULL,
      eventType VARCHAR(32) NOT NULL,
      occurredAt DATETIME(3) NOT NULL,
      KEY output_event_keys_user_task_idx (userId, taskId, occurredAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;

export const listeningLabMigration = {
  id: "20260615_listening_lab",
  statements: [
    `CREATE TABLE IF NOT EXISTS listening_progress (
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      playCount INT NOT NULL DEFAULT 0,
      slowPlayCount INT NOT NULL DEFAULT 0,
      transcriptRevealCount INT NOT NULL DEFAULT 0,
      dictationAttemptCount INT NOT NULL DEFAULT 0,
      dictationBestScore DECIMAL(6,4) NOT NULL DEFAULT 0,
      shadowingAttemptCount INT NOT NULL DEFAULT 0,
      shadowingStatus VARCHAR(32) NOT NULL DEFAULT 'unseen',
      completedSessionCount INT NOT NULL DEFAULT 0,
      lastPracticedAt DATETIME(3),
      updatedAt DATETIME(3) NOT NULL,
      PRIMARY KEY (userId, knowledgeItemId),
      KEY listening_progress_user_practiced_idx (userId, lastPracticedAt),
      KEY listening_progress_shadowing_idx (userId, shadowingStatus)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS listening_event_keys (
      idempotencyKey VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      eventType VARCHAR(32) NOT NULL,
      occurredAt DATETIME(3) NOT NULL,
      KEY listening_event_keys_user_item_idx (userId, knowledgeItemId, occurredAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;


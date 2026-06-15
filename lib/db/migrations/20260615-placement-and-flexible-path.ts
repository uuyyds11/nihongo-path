export const placementMigration = {
  id: "20260615_placement_and_flexible_path",
  statements: [
    `CREATE TABLE IF NOT EXISTS placement_attempts (
      id VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      status VARCHAR(32) NOT NULL,
      recommendedLevel VARCHAR(16),
      recommendedTopicId VARCHAR(191),
      resultJson JSON,
      startedAt DATETIME(3) NOT NULL,
      completedAt DATETIME(3),
      updatedAt DATETIME(3) NOT NULL,
      activeUserId VARCHAR(191)
        GENERATED ALWAYS AS (
          CASE WHEN status = 'active' THEN userId ELSE NULL END
        ) STORED,
      UNIQUE KEY placement_active_user_status_idx (activeUserId),
      KEY placement_attempts_user_updated_idx (userId, updatedAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS placement_answers (
      id VARCHAR(191) PRIMARY KEY,
      attemptId VARCHAR(191) NOT NULL,
      userId VARCHAR(191) NOT NULL,
      questionTemplateId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      level VARCHAR(16) NOT NULL,
      skill VARCHAR(32) NOT NULL,
      difficulty DECIMAL(5,2) NOT NULL,
      isCorrect TINYINT(1) NOT NULL,
      uncertain TINYINT(1) NOT NULL,
      responseTimeMs INT NOT NULL,
      answerJson JSON NOT NULL,
      occurredAt DATETIME(3) NOT NULL,
      idempotencyKey VARCHAR(191) NOT NULL UNIQUE,
      KEY placement_answers_attempt_time_idx (attemptId, occurredAt),
      KEY placement_answers_user_skill_idx (userId, skill, occurredAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS user_learning_preferences (
      userId VARCHAR(191) PRIMARY KEY,
      startMode VARCHAR(32) NOT NULL,
      currentLevel VARCHAR(16) NOT NULL,
      currentTopicId VARCHAR(191),
      placementAttemptId VARCHAR(191),
      updatedAt DATETIME(3) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS route_confirmations (
      userId VARCHAR(191) NOT NULL,
      scopeType VARCHAR(32) NOT NULL,
      scopeId VARCHAR(191) NOT NULL,
      status VARCHAR(32) NOT NULL,
      source VARCHAR(32) NOT NULL,
      sampledItemCount INT NOT NULL,
      failedItemCount INT NOT NULL,
      updatedAt DATETIME(3) NOT NULL,
      PRIMARY KEY (userId, scopeType, scopeId),
      KEY route_confirmations_user_status_idx (userId, status, updatedAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;

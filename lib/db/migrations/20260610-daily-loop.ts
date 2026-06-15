export const dailyLoopMigration = {
  id: "20260610_daily_loop",
  statements: [
    `CREATE TABLE IF NOT EXISTS daily_goals (
      userId VARCHAR(191) PRIMARY KEY,
      targetMinutes INT NOT NULL,
      updatedAt DATETIME(3) NOT NULL,
      CONSTRAINT daily_goals_target_minutes_chk CHECK (targetMinutes IN (10, 15, 20))
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS study_sessions (
      id VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      \`date\` VARCHAR(10) NOT NULL,
      status VARCHAR(32) NOT NULL,
      targetMinutes INT NOT NULL,
      startedAt DATETIME(3) NOT NULL,
      completedAt DATETIME(3),
      summaryJson JSON,
      UNIQUE KEY study_sessions_user_date_unique (userId, \`date\`),
      KEY study_sessions_user_status_idx (userId, status, \`date\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS session_tasks (
      id VARCHAR(191) PRIMARY KEY,
      sessionId VARCHAR(191) NOT NULL,
      userId VARCHAR(191) NOT NULL,
      orderIndex INT NOT NULL,
      segment VARCHAR(32) NOT NULL,
      status VARCHAR(32) NOT NULL,
      knowledgeItemId VARCHAR(191),
      questionTemplateId VARCHAR(191),
      questionType VARCHAR(64),
      promptJson JSON,
      answerJson JSON,
      sourceTaskId VARCHAR(191),
      availableAtOrder INT,
      resultJson JSON,
      completedAt DATETIME(3),
      UNIQUE KEY session_tasks_session_order_unique (sessionId, orderIndex),
      KEY session_tasks_session_status_idx (sessionId, status, orderIndex),
      KEY session_tasks_user_item_idx (userId, knowledgeItemId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;

export const listeningLessonProgressMigration = {
  id: "20260714_listening_lesson_progress",
  statements: [
    `CREATE TABLE IF NOT EXISTS listening_lesson_progress (
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      currentStage VARCHAR(32) NOT NULL,
      currentPhraseIndex INT NOT NULL DEFAULT 0,
      stageStateJson JSON NOT NULL,
      startedAt DATETIME(3) NOT NULL,
      updatedAt DATETIME(3) NOT NULL,
      completedAt DATETIME(3),
      PRIMARY KEY (userId, knowledgeItemId),
      KEY listening_lesson_progress_updated_idx (userId, updatedAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;

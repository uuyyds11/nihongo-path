export const listeningLoopMigration = {
  id: "20260714_listening_loop",
  statements: [
    `ALTER TABLE listening_progress
      ADD COLUMN loopStatus VARCHAR(32) NOT NULL DEFAULT 'not_started',
      ADD COLUMN loopStage VARCHAR(32) NOT NULL DEFAULT 'initial',
      ADD COLUMN loopPhase VARCHAR(32) NOT NULL DEFAULT 'blind_listening',
      ADD COLUMN currentSentenceIndex INT NOT NULL DEFAULT 0,
      ADD COLUMN difficultyRating VARCHAR(16),
      ADD COLUMN loopCycle INT NOT NULL DEFAULT 1,
      ADD COLUMN loopStageStartedAt DATETIME(3),
      ADD COLUMN nextLoopReviewAt DATETIME(3),
      ADD COLUMN loopCompletedAt DATETIME(3),
      ADD KEY listening_progress_loop_priority_idx
        (userId, loopStatus, nextLoopReviewAt)`,
    `CREATE TABLE IF NOT EXISTS listening_loop_stage_completions (
      id BIGINT NOT NULL AUTO_INCREMENT,
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      loopCycle INT NOT NULL,
      loopStage VARCHAR(32) NOT NULL,
      completedAt DATETIME(3) NOT NULL,
      PRIMARY KEY (id),
      UNIQUE KEY listening_loop_stage_unique
        (userId, knowledgeItemId, loopCycle, loopStage),
      KEY listening_loop_stage_user_completed_idx (userId, completedAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS listening_loop_event_keys (
      idempotencyKey VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      action VARCHAR(32) NOT NULL,
      occurredAt DATETIME(3) NOT NULL,
      KEY listening_loop_event_user_item_idx
        (userId, knowledgeItemId, occurredAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;

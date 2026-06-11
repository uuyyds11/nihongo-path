export const n5CurriculumMigration = {
  id: "20260611_n5_curriculum",
  statements: [
    `CREATE TABLE IF NOT EXISTS lesson_units (
      id VARCHAR(191) PRIMARY KEY,
      topicId VARCHAR(191) NOT NULL,
      code VARCHAR(64) NOT NULL,
      title VARCHAR(191) NOT NULL,
      description TEXT NOT NULL,
      orderIndex INT NOT NULL,
      estimatedMinutes INT NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      UNIQUE KEY lesson_units_topic_code_unique (topicId, code),
      UNIQUE KEY lesson_units_topic_order_unique (topicId, orderIndex),
      KEY lesson_units_topic_active_idx (topicId, active, orderIndex)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS lesson_unit_items (
      lessonUnitId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      orderIndex INT NOT NULL,
      role VARCHAR(32) NOT NULL,
      PRIMARY KEY (lessonUnitId, knowledgeItemId),
      UNIQUE KEY lesson_unit_items_order_unique (lessonUnitId, orderIndex),
      KEY lesson_unit_items_item_idx (knowledgeItemId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS explanations (
      id VARCHAR(191) PRIMARY KEY,
      knowledgeItemId VARCHAR(191) NOT NULL,
      title VARCHAR(191) NOT NULL,
      summary TEXT NOT NULL,
      detail TEXT NOT NULL,
      examplesJson JSON NOT NULL,
      UNIQUE KEY explanations_item_unique (knowledgeItemId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS confusion_links (
      id VARCHAR(191) PRIMARY KEY,
      sourceKnowledgeItemId VARCHAR(191) NOT NULL,
      targetKnowledgeItemId VARCHAR(191) NOT NULL,
      reason TEXT NOT NULL,
      contrast TEXT NOT NULL,
      UNIQUE KEY confusion_links_pair_unique (sourceKnowledgeItemId, targetKnowledgeItemId),
      KEY confusion_links_source_idx (sourceKnowledgeItemId),
      KEY confusion_links_target_idx (targetKnowledgeItemId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;

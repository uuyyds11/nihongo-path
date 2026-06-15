export const readingLabMigration = {
  id: "20260615_reading_lab",
  statements: [
    `CREATE TABLE IF NOT EXISTS reading_documents (
      id VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      title VARCHAR(120) NOT NULL,
      body MEDIUMTEXT NOT NULL,
      level VARCHAR(16) NOT NULL,
      sourceUrl VARCHAR(1000),
      createdAt DATETIME(3) NOT NULL,
      updatedAt DATETIME(3) NOT NULL,
      KEY reading_documents_user_updated_idx (userId, updatedAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS reader_saved_items (
      id VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      documentId VARCHAR(191) NOT NULL,
      itemType VARCHAR(16) NOT NULL,
      surface VARCHAR(500) NOT NULL,
      surfaceHash CHAR(64) NOT NULL,
      reading VARCHAR(500),
      meaning TEXT NOT NULL,
      contextSentence TEXT NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      createdAt DATETIME(3) NOT NULL,
      UNIQUE KEY reader_saved_items_unique (userId, documentId, itemType, surfaceHash),
      KEY reader_saved_items_user_created_idx (userId, createdAt),
      KEY reader_saved_items_knowledge_idx (knowledgeItemId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `INSERT INTO courses
      (id, code, title, description, targetLevel, active, createdAt, updatedAt)
     VALUES
      ('course-reader', 'reader', '个人阅读词库', '阅读实验室收藏内容', 'Personal', 0, NOW(3), NOW(3))
     ON DUPLICATE KEY UPDATE updatedAt = VALUES(updatedAt)`,
    `INSERT INTO topics
      (id, courseId, code, title, description, orderIndex, prerequisiteTopicId,
       masteryWeightsJson, active)
     VALUES
      ('topic-reader-personal', 'course-reader', 'reader-personal', '个人阅读收藏',
       '阅读实验室中收藏的词语和句子', 1, NULL,
       JSON_OBJECT('vocabulary', 0.6, 'kanji', 0.1, 'grammar', 0.3, 'listening', 0, 'speaking', 0),
       0)
     ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description)`,
  ],
} as const;

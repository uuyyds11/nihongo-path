export const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(191) PRIMARY KEY,
    displayName VARCHAR(191) NOT NULL,
    createdAt VARCHAR(32) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS learning_stages (
    id VARCHAR(191) PRIMARY KEY,
    code VARCHAR(32) NOT NULL,
    title VARCHAR(191) NOT NULL,
    orderIndex INT NOT NULL,
    UNIQUE KEY learning_stages_code_unique (code)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS lessons (
    id VARCHAR(191) PRIMARY KEY,
    stageId VARCHAR(191) NOT NULL,
    type VARCHAR(64) NOT NULL,
    title VARCHAR(191) NOT NULL,
    description TEXT NOT NULL,
    orderIndex INT NOT NULL,
    estimatedMinutes INT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS lesson_items (
    id VARCHAR(191) PRIMARY KEY,
    lessonId VARCHAR(191) NOT NULL,
    itemType VARCHAR(64) NOT NULL,
    contentJson LONGTEXT NOT NULL,
    orderIndex INT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS daily_plans (
    id VARCHAR(191) PRIMARY KEY,
    userId VARCHAR(191) NOT NULL,
    \`date\` VARCHAR(10) NOT NULL,
    stageCode VARCHAR(32) NOT NULL,
    status VARCHAR(64) NOT NULL,
    UNIQUE KEY daily_plans_user_date_unique (userId, \`date\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS progress_records (
    id VARCHAR(191) PRIMARY KEY,
    userId VARCHAR(191) NOT NULL,
    itemType VARCHAR(64) NOT NULL,
    itemId VARCHAR(191) NOT NULL,
    status VARCHAR(64) NOT NULL,
    correctCount INT NOT NULL,
    wrongCount INT NOT NULL,
    lastReviewedAt VARCHAR(32),
    nextReviewAt VARCHAR(32),
    UNIQUE KEY progress_records_user_item_unique (userId, itemType, itemId)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS pronunciation_progress (
    id VARCHAR(191) PRIMARY KEY,
    userId VARCHAR(191) NOT NULL,
    itemId VARCHAR(191) NOT NULL,
    status VARCHAR(64) NOT NULL,
    practiceCount INT NOT NULL,
    lastPracticedAt VARCHAR(32) NOT NULL,
    lastSelfRating VARCHAR(64) NOT NULL,
    UNIQUE KEY pronunciation_progress_user_item_unique (userId, itemId)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS kana_mode_progress (
    id VARCHAR(191) PRIMARY KEY,
    userId VARCHAR(191) NOT NULL,
    itemId VARCHAR(191) NOT NULL,
    mode VARCHAR(64) NOT NULL,
    status VARCHAR(64) NOT NULL,
    srsLevel INT NOT NULL,
    correctCount INT NOT NULL,
    wrongCount INT NOT NULL,
    streak INT NOT NULL,
    lastPracticedAt VARCHAR(32),
    nextReviewAt VARCHAR(32),
    UNIQUE KEY kana_mode_progress_user_item_mode_unique (userId, itemId, mode)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS mistake_records (
    id VARCHAR(191) PRIMARY KEY,
    userId VARCHAR(191) NOT NULL,
    itemId VARCHAR(191) NOT NULL,
    mode VARCHAR(64) NOT NULL,
    direction VARCHAR(64) NOT NULL,
    wrongCount INT NOT NULL,
    lastWrongAt VARCHAR(32),
    lastCorrectAt VARCHAR(32),
    active TINYINT(1) NOT NULL,
    UNIQUE KEY mistake_records_user_item_mode_direction_unique (userId, itemId, mode, direction)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS daily_task_records (
    id VARCHAR(191) PRIMARY KEY,
    userId VARCHAR(191) NOT NULL,
    \`date\` VARCHAR(10) NOT NULL,
    taskId VARCHAR(191) NOT NULL,
    taskType VARCHAR(64) NOT NULL,
    mode VARCHAR(64) NOT NULL,
    status VARCHAR(64) NOT NULL,
    targetItemIdsJson LONGTEXT NOT NULL,
    completedAt VARCHAR(32),
    UNIQUE KEY daily_task_records_user_date_task_unique (userId, \`date\`, taskId)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

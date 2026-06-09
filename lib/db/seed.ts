import type { Pool } from "mysql2/promise";
import { allKana } from "@/lib/content/kana";
import { kanaCoreSeed } from "@/lib/content/kana-learning-core";
import { n5Grammar, n5Vocabulary } from "@/lib/content/n5";

export async function seedLearningCore(db: Pool) {
  const now = new Date();

  await db.execute(
    `INSERT INTO courses
      (id, code, title, description, targetLevel, active, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       description = VALUES(description),
       targetLevel = VALUES(targetLevel),
       active = VALUES(active),
       updatedAt = VALUES(updatedAt)`,
    [
      "course-n5",
      "n5",
      "JLPT N5",
      "入门词汇、语法和简单句",
      "N5",
      1,
      now,
      now,
    ]
  );

  const { topic } = kanaCoreSeed;
  await db.execute(
    `INSERT INTO topics
      (id, courseId, code, title, description, orderIndex, prerequisiteTopicId, masteryWeightsJson, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       description = VALUES(description),
       orderIndex = VALUES(orderIndex),
       prerequisiteTopicId = VALUES(prerequisiteTopicId),
       masteryWeightsJson = VALUES(masteryWeightsJson),
       active = VALUES(active)`,
    [
      topic.id,
      topic.courseId,
      topic.code,
      topic.title,
      topic.description,
      topic.orderIndex,
      topic.prerequisiteTopicId,
      JSON.stringify(topic.masteryWeights),
      topic.active ? 1 : 0,
    ]
  );

  for (const item of kanaCoreSeed.knowledgeItems) {
    await db.execute(
      `INSERT INTO knowledge_items
        (id, topicId, kind, slug, title, contentJson, difficulty, primarySkill, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title),
         contentJson = VALUES(contentJson),
         difficulty = VALUES(difficulty),
         primarySkill = VALUES(primarySkill),
         active = VALUES(active)`,
      [
        item.id,
        item.topicId,
        item.kind,
        item.slug,
        item.title,
        JSON.stringify(item.content),
        item.difficulty,
        item.primarySkill,
        item.active ? 1 : 0,
      ]
    );
  }

  for (const template of kanaCoreSeed.questionTemplates) {
    await db.execute(
      `INSERT INTO question_templates
        (id, primaryKnowledgeItemId, questionType, promptJson, answerJson, explanationId, difficulty, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         promptJson = VALUES(promptJson),
         answerJson = VALUES(answerJson),
         explanationId = VALUES(explanationId),
         difficulty = VALUES(difficulty),
         active = VALUES(active)`,
      [
        template.id,
        template.primaryKnowledgeItemId,
        template.questionType,
        JSON.stringify(template.prompt),
        JSON.stringify(template.answer),
        template.explanationId,
        template.difficulty,
        template.active ? 1 : 0,
      ]
    );
  }
}

export async function seedDatabase(db: Pool) {
  const now = new Date().toISOString();

  await db.execute(
    "INSERT IGNORE INTO users (id, displayName, createdAt) VALUES (?, ?, ?)",
    ["local-user", "本地学习者", now]
  );

  for (const stage of [
    ["stage-kana", "kana", "五十音", 1],
    ["stage-n5", "n5", "JLPT N5", 2],
    ["stage-n4", "n4", "JLPT N4", 3],
    ["stage-n3", "n3", "JLPT N3", 4],
    ["stage-n2", "n2", "JLPT N2", 5],
    ["stage-n1", "n1", "JLPT N1", 6],
  ]) {
    await db.execute(
      "INSERT IGNORE INTO learning_stages (id, code, title, orderIndex) VALUES (?, ?, ?, ?)",
      stage
    );
  }

  await db.execute(
    `INSERT IGNORE INTO lessons
      (id, stageId, type, title, description, orderIndex, estimatedMinutes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      "lesson-kana-foundation",
      "stage-kana",
      "kana",
      "五十音基础",
      "学习平假名、片假名和罗马音识别。",
      1,
      20,
    ]
  );

  for (const [index, item] of allKana.entries()) {
    await db.execute(
      `INSERT IGNORE INTO lesson_items
        (id, lessonId, itemType, contentJson, orderIndex)
       VALUES (?, ?, ?, ?, ?)`,
      [item.id, "lesson-kana-foundation", "kana", JSON.stringify(item), index + 1]
    );
  }

  for (const [index, item] of n5Vocabulary.entries()) {
    await db.execute(
      `INSERT IGNORE INTO lesson_items
        (id, lessonId, itemType, contentJson, orderIndex)
       VALUES (?, ?, ?, ?, ?)`,
      [item.id, "lesson-kana-foundation", "word", JSON.stringify(item), 100 + index]
    );
  }

  for (const [index, item] of n5Grammar.entries()) {
    await db.execute(
      `INSERT IGNORE INTO lesson_items
        (id, lessonId, itemType, contentJson, orderIndex)
       VALUES (?, ?, ?, ?, ?)`,
      [item.id, "lesson-kana-foundation", "grammar_point", JSON.stringify(item), 200 + index]
    );
  }

  await seedLearningCore(db);
}

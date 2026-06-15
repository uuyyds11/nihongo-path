import { familyDailyLifeTopic } from "@/lib/curriculum/topics/family-daily-life";
import { greetingsTopic } from "@/lib/curriculum/topics/greetings";
import { logicalArgumentsTopic } from "@/lib/curriculum/topics/n1/logical-arguments";
import { mediaSynthesisTopic } from "@/lib/curriculum/topics/n1/media-synthesis";
import { stanceNuanceTopic } from "@/lib/curriculum/topics/n1/stance-nuance";
import { comparisonJudgmentTopic } from "@/lib/curriculum/topics/n2/comparison-judgment";
import { formalProceduresTopic } from "@/lib/curriculum/topics/n2/formal-procedures";
import { newsSocietyTopic } from "@/lib/curriculum/topics/n2/news-society";
import { causesConditionsTopic } from "@/lib/curriculum/topics/n3/causes-conditions";
import { explanatoryOpinionsTopic } from "@/lib/curriculum/topics/n3/explanatory-opinions";
import { workplaceReportsTopic } from "@/lib/curriculum/topics/n3/workplace-reports";
import { experiencesPlansTopic } from "@/lib/curriculum/topics/n4/experiences-plans";
import { requestsRulesTopic } from "@/lib/curriculum/topics/n4/requests-rules";
import { verbFormsTopic } from "@/lib/curriculum/topics/n4/verb-forms";
import { numbersTimeTopic } from "@/lib/curriculum/topics/numbers-time";
import type { CurriculumCourseDefinition } from "@/lib/curriculum/types";

export const curriculumCourses = [
  {
    id: "course-n5",
    code: "n5",
    title: "JLPT N5",
    description: "基础词汇、语法和日常表达",
    targetLevel: "N5",
    orderIndex: 1,
  },
  {
    id: "course-n4",
    code: "n4",
    title: "JLPT N4",
    description: "基础日语向日常理解与表达进阶",
    targetLevel: "N4",
    orderIndex: 2,
  },
  {
    id: "course-n3",
    code: "n3",
    title: "JLPT N3",
    description: "复杂日常表达、说明文与职场沟通",
    targetLevel: "N3",
    orderIndex: 3,
  },
  {
    id: "course-n2",
    code: "n2",
    title: "JLPT N2",
    description: "社会生活、正式沟通与新闻理解",
    targetLevel: "N2",
    orderIndex: 4,
  },
  {
    id: "course-n1",
    code: "n1",
    title: "JLPT N1",
    description: "抽象论述、细微语气与综合理解",
    targetLevel: "N1",
    orderIndex: 5,
  },
] as const satisfies readonly CurriculumCourseDefinition[];

export const n5Curriculum = [
  greetingsTopic,
  numbersTimeTopic,
  familyDailyLifeTopic,
] as const;

export const n4Curriculum = [
  verbFormsTopic,
  experiencesPlansTopic,
  requestsRulesTopic,
] as const;

export const n3Curriculum = [
  causesConditionsTopic,
  workplaceReportsTopic,
  explanatoryOpinionsTopic,
] as const;

export const n2Curriculum = [
  formalProceduresTopic,
  comparisonJudgmentTopic,
  newsSocietyTopic,
] as const;

export const n1Curriculum = [
  stanceNuanceTopic,
  logicalArgumentsTopic,
  mediaSynthesisTopic,
] as const;

export const allCurriculum = [
  ...n5Curriculum,
  ...n4Curriculum,
  ...n3Curriculum,
  ...n2Curriculum,
  ...n1Curriculum,
] as const;

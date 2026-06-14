import { familyDailyLifeTopic } from "@/lib/curriculum/topics/family-daily-life";
import { greetingsTopic } from "@/lib/curriculum/topics/greetings";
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

export const allCurriculum = [...n5Curriculum, ...n4Curriculum] as const;

import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ListeningLessonFlow } from "@/components/listening/listening-lesson-flow";
import { getPronunciationCoach } from "@/lib/curriculum/pronunciation-coach";

export default async function ListeningLessonPage({ params, searchParams }: {
  params: Promise<{ knowledgeItemId: string }>;
  searchParams: Promise<{ sessionId?: string; taskId?: string }>;
}) {
  const [{ knowledgeItemId }, context] = await Promise.all([params, searchParams]);
  const coach = getPronunciationCoach(knowledgeItemId);
  if (!coach || coach.level !== "n5") notFound();

  return <AppShell><main className="w-full py-2"><ListeningLessonFlow coach={coach} sessionId={context.sessionId} taskId={context.taskId} /></main></AppShell>;
}

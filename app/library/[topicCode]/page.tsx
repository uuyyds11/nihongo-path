import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { TopicDetail } from "@/components/library/topic-detail";
import { getCurriculumTopicPageData } from "@/lib/app-data";

export const dynamic = "force-dynamic";

export default async function CurriculumTopicPage({
  params,
}: {
  params: Promise<{ topicCode: string }>;
}) {
  const { topicCode } = await params;
  const topic = await getCurriculumTopicPageData(topicCode);

  if (!topic) {
    notFound();
  }

  return (
    <AppShell>
      <TopicDetail topic={topic} />
    </AppShell>
  );
}

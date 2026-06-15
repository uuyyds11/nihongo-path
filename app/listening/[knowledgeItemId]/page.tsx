import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ListeningWorkspace } from "@/components/listening/listening-workspace";
import { getListeningWorkspace } from "@/lib/listening/service";

export const dynamic = "force-dynamic";

export default async function ListeningTrackPage({
  params,
}: {
  params: Promise<{ knowledgeItemId: string }>;
}) {
  const { knowledgeItemId } = await params;
  const data = await getListeningWorkspace(knowledgeItemId);
  if (!data) notFound();

  return (
    <AppShell>
      <ListeningWorkspace initialData={data} />
    </AppShell>
  );
}

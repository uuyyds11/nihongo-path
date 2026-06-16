import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { OutputWorkspace } from "@/components/output/output-workspace";
import { getOutputWorkspace } from "@/lib/output/service";

export const dynamic = "force-dynamic";

export default async function OutputTaskPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const { taskId } = await params;
  const workspace = await getOutputWorkspace(taskId);
  if (!workspace) notFound();

  return (
    <AppShell>
      <OutputWorkspace initialData={workspace} />
    </AppShell>
  );
}

import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ReadingWorkspace } from "@/components/reading/reading-workspace";
import { getReadingWorkspace } from "@/lib/reading/service";

export const dynamic = "force-dynamic";

export default async function ReadingDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getReadingWorkspace(id);
  if (!data) notFound();
  return <AppShell><ReadingWorkspace initialData={data} /></AppShell>;
}

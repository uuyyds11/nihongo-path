import { AppShell } from "@/components/app-shell";
import { OutputLibrary } from "@/components/output/output-library";
import { getOutputLibrary } from "@/lib/output/service";

export const dynamic = "force-dynamic";

export default async function OutputPage() {
  const tasks = await getOutputLibrary();
  return (
    <AppShell>
      <OutputLibrary tasks={tasks} />
    </AppShell>
  );
}

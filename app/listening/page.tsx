import { AppShell } from "@/components/app-shell";
import { ListeningLibrary } from "@/components/listening/listening-library";
import { getListeningLibrary } from "@/lib/listening/service";

export const dynamic = "force-dynamic";

export default async function ListeningPage() {
  const tracks = await getListeningLibrary();
  return (
    <AppShell>
      <ListeningLibrary tracks={tracks} />
    </AppShell>
  );
}


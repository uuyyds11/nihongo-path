import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { listeningCatalog } from "@/lib/listening/catalog";

const outputDirectory = path.join(process.cwd(), "public", "audio", "listening");
const execFileAsync = promisify(execFile);

async function main(): Promise<void> {
  await mkdir(outputDirectory, { recursive: true });

  for (const track of listeningCatalog) {
    const filePath = path.join(outputDirectory, `${track.knowledgeItemId}.mp3`);
    if (await isUsableFile(filePath)) {
      console.log(`skip ${track.knowledgeItemId}`);
      continue;
    }

    const url = new URL("https://translate.google.com/translate_tts");
    url.search = new URLSearchParams({
      ie: "UTF-8",
      client: "tw-ob",
      tl: "ja",
      q: track.transcript,
    }).toString();

    await downloadAudio(url, filePath);
    const fileSize = (await stat(filePath)).size;
    if (fileSize < 1_000) {
      throw new Error(
        `Failed to generate ${track.knowledgeItemId}: invalid audio response`,
      );
    }

    console.log(`saved ${track.knowledgeItemId} (${fileSize} bytes)`);
    await delay(150);
  }
}

async function downloadAudio(url: URL, filePath: string): Promise<void> {
  if (process.platform === "win32") {
    const command =
      "$ProgressPreference='SilentlyContinue'; " +
      "Invoke-WebRequest -Uri $env:NIHONGO_AUDIO_URL -OutFile $env:NIHONGO_AUDIO_FILE " +
      "-Headers @{'User-Agent'='Mozilla/5.0'} -UseBasicParsing -TimeoutSec 60";
    await execFileAsync("powershell.exe", [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      command,
    ], {
      env: {
        ...process.env,
        NIHONGO_AUDIO_URL: url.toString(),
        NIHONGO_AUDIO_FILE: filePath,
      },
    });
    return;
  }

  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!response.ok) {
    throw new Error(`Audio request failed with HTTP ${response.status}`);
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("audio")) {
    throw new Error(`Audio request returned ${contentType || "unknown content"}`);
  }
  await writeFile(filePath, Buffer.from(await response.arrayBuffer()));
}

async function isUsableFile(filePath: string): Promise<boolean> {
  try {
    return (await stat(filePath)).size >= 1_000;
  } catch {
    return false;
  }
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

void main();

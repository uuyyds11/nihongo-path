import { NextResponse } from "next/server";
import { getListeningLibrary } from "@/lib/listening/service";

export async function GET() {
  return NextResponse.json({ tracks: await getListeningLibrary() });
}


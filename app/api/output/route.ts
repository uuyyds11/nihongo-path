import { NextResponse } from "next/server";
import { getOutputLibrary } from "@/lib/output/service";

export async function GET() {
  return NextResponse.json({ tasks: await getOutputLibrary() });
}

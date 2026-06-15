import { NextResponse } from "next/server";
import { createReadingDocument, getReadingDocuments } from "@/lib/reading/service";

export async function GET() {
  return NextResponse.json({ documents: await getReadingDocuments() });
}

export async function POST(request: Request) {
  try {
    const document = await createReadingDocument(await request.json());
    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "无法创建阅读材料。" },
      { status: 400 },
    );
  }
}

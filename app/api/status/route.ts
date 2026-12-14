import { NextResponse } from "next/server";
import { isAiConfigured } from "@/lib/ai";
import { AI_MODELS } from "@/lib/data";

// Lightweight gateway probe for the Status page. Never leaks keys or
// upstream model names — only booleans and counts.
export async function GET() {
  const free = AI_MODELS.filter((m) => m.status === "available").length;
  return NextResponse.json({
    configured: isAiConfigured(),
    catalog: { total: AI_MODELS.length, available: free },
    checkedAt: new Date().toISOString(),
  });
}

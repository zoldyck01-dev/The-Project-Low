import { NextResponse } from "next/server";
import { AI_MODELS } from "@/lib/data";
import { isAiConfigured } from "@/lib/ai";

// Catalog proxy: the client never needs the upstream key. The live `available`
// flags stay as ported from the source catalog; this route additionally
// reports whether the server gateway is configured at all.
export async function GET() {
  return NextResponse.json({
    models: AI_MODELS,
    gatewayConfigured: isAiConfigured(),
  });
}

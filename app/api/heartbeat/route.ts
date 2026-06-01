import { NextRequest, NextResponse } from "next/server";
import { heartbeatPayloadSchema } from "@/lib/heartbeat-schema";
import { getSupabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!process.env.PULSE_INGEST_TOKEN || token !== process.env.PULSE_INGEST_TOKEN) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = heartbeatPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
  }

  const { system_id, status, version, metrics } = parsed.data;
  const supabase = getSupabase();
  const { error } = await supabase.from("pulse_heartbeats").insert({
    system_id,
    status,
    version: version ?? null,
    metrics: metrics ?? {},
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

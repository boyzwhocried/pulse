import { NextRequest, NextResponse } from "next/server";
import { getSystemsWithStatus } from "@/lib/systems";
import { generateBriefing } from "@/lib/briefing";
import { sendTelegram } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const systems = await getSystemsWithStatus();
  const briefing = await generateBriefing(systems);
  await sendTelegram(`*Pulse daily briefing*\n\n${briefing}`);
  return NextResponse.json({ ok: true, systems: systems.length });
}

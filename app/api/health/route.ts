import { NextResponse } from "next/server";

// Pulse's own health endpoint. Lives under /api so it's outside the
// dashboard auth gate (proxy matcher excludes /api). Pulse registers itself
// as a pull system so it appears on its own board (dogfood).
export async function GET() {
  return NextResponse.json({
    status: "up",
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev",
  });
}

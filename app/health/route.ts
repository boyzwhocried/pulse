import { NextResponse } from "next/server";

// Pulse's own health endpoint. Pulse registers itself as a pull system
// so it appears on its own board (dogfood).
export async function GET() {
  return NextResponse.json({
    status: "up",
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev",
  });
}

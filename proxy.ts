import { NextRequest, NextResponse } from "next/server";

// Gate the dashboard with HTTP Basic auth. API routes carry their own
// bearer/cron auth, so they are excluded from the matcher.
// (Next 16 renamed the "middleware" convention to "proxy".)
export const config = { matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"] };

export function proxy(req: NextRequest) {
  const user = process.env.PULSE_DASHBOARD_USER;
  const pass = process.env.PULSE_DASHBOARD_PASS;
  if (!user || !pass) return NextResponse.next(); // unset = open (local dev)

  const header = req.headers.get("authorization");
  if (header) {
    const [, encoded] = header.split(" ");
    const [u, p] = atob(encoded ?? "").split(":");
    if (u === user && p === pass) return NextResponse.next();
  }
  return new NextResponse("Auth required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Pulse"' },
  });
}

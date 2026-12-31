import { NextResponse, type NextRequest } from "next/server";
import { isStaging, stagingAllows } from "@nws/shared/staging";

// Does nothing except on the staging copy. Uptime monitors may read the health check without the password.
export function proxy(request: NextRequest) {
  if (!isStaging() || request.nextUrl.pathname.startsWith("/api/v1/health")) return NextResponse.next();
  const hidden = { "X-Robots-Tag": "noindex, nofollow" };
  if (stagingAllows(request.headers.get("authorization"))) return NextResponse.next({ headers: hidden });
  return new NextResponse("This is a private test copy.", { status: 401, headers: { ...hidden, "WWW-Authenticate": 'Basic realm="Staging"' } });
}

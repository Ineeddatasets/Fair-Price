import { NextResponse, type NextRequest } from "next/server";

/**
 * The mobile app calls these APIs directly. Native apps ignore CORS, but the
 * Expo web build and dev tools need it. The app sends no cookies, so a wildcard is safe.
 */
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, x-device-id",
  "access-control-max-age": "86400",
};

export function middleware(req: NextRequest) {
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: CORS });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: "/api/:path*" };

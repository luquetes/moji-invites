import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { shouldRedirectToCanonical } from "@/lib/publicUrl";

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0] ?? request.nextUrl.hostname;
  if (shouldRedirectToCanonical(host)) {
    const canonical = process.env.NEXT_PUBLIC_APP_URL!.replace(/\/$/, "");
    const target = new URL(request.nextUrl.pathname + request.nextUrl.search, canonical);
    return NextResponse.redirect(target, 308);
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

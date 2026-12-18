import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/safe-next";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (path.startsWith("/c/")) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    if (!rateLimit(`c:${ip}`, 60, 60_000)) return new NextResponse("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
    return NextResponse.next();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next(); // demo mode

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user && path.startsWith("/dashboard")) return NextResponse.redirect(new URL("/login", req.url));
  if (user && path === "/login") return NextResponse.redirect(new URL(safeNext(req.nextUrl.searchParams.get("next")), req.url));
  return res;
}

export const config = { matcher: ["/dashboard/:path*", "/login", "/c/:path*"] };

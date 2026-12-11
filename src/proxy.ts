import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import {
  SOURCE_COOKIE,
  SOURCE_COOKIE_MAX_AGE,
  attributionFromParams,
  encodeAttribution,
  isBot,
} from "@/lib/attribution";

// Pages anyone can open without signing in.
const PUBLIC_PATHS = ["/", "/login", "/auth", "/join", "/privacy", "/terms", "/api/cron"];

function isPublic(path: string) {
  return PUBLIC_PATHS.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(`${p}/`)));
}

/**
 * Runs before every page: keeps the sign-in session fresh and sends
 * signed-out visitors to the sign-in page.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Must run before anything else so a refreshed session is saved.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;

  // A tagged link from social media (e.g. ?src=tiktok): count the visit once per
  // browser and remember the tag so it can be saved on the account at sign-up.
  const attribution = request.method === "GET" ? attributionFromParams(request.nextUrl.searchParams) : null;
  let sourceCookie: string | null = null;
  if (attribution && !isBot(request.headers.get("user-agent"))) {
    const value = encodeAttribution(attribution);
    if (request.cookies.get(SOURCE_COOKIE)?.value !== value) {
      sourceCookie = value;
      await supabase
        .rpc("track_visit", { p_source: attribution.source, p_campaign: attribution.campaign, p_content: attribution.content })
        .then(() => undefined, () => undefined);
    }
  }
  const withSource = (res: NextResponse) => {
    if (sourceCookie) {
      res.cookies.set(SOURCE_COOKIE, sourceCookie, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: SOURCE_COOKIE_MAX_AGE,
      });
    }
    return res;
  };

  if (!signedIn && !isPublic(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", path + request.nextUrl.search);
    return withSource(NextResponse.redirect(url));
  }

  return withSource(response);
}

export const config = {
  matcher: [
    // Everything except static files, icons and the app manifest.
    "/((?!_next/static|_next/image|icons/|icon.svg|apple-icon|manifest.webmanifest|favicon.ico|robots.txt|sw.js|stickers/).*)",
  ],
};

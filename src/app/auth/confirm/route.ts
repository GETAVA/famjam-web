import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/format";

/**
 * Where the sign-in email's link lands. Works with both Supabase email styles:
 *  - token_hash links (recommended: work even if opened on a different device)
 *  - ?code= links (Supabase's default template; must open on the same browser)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = (params.get("type") ?? "email") as EmailOtpType;
  const code = params.get("code");

  const supabase = await createClient();
  let ok = false;
  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  const store = await cookies();
  const next = safeNext(store.get("fj_next")?.value);
  store.delete("fj_next");
  redirect(ok ? next : "/login?error=link");
}

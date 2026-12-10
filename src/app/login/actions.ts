"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/format";
import { siteUrl } from "@/lib/family";
import { SOURCE_COOKIE, decodeAttribution } from "@/lib/attribution";

export type LoginState = { step: "email" | "code"; email?: string; error?: string; notice?: string };

const NEXT_COOKIE = "fj_next";

export async function loginAction(prev: LoginState, formData: FormData): Promise<LoginState> {
  const intent = String(formData.get("intent") ?? "send");

  if (intent === "restart") return { step: "email" };

  if (intent === "send") {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { step: "email", email, error: "Please enter a valid email address." };
    }
    // Remember where to go after the link is tapped (e.g. an invite page).
    const next = safeNext(String(formData.get("next") ?? ""));
    (await cookies()).set(NEXT_COOKIE, next, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60,
    });

    // Where this person came from, saved on the account only if it's a new sign-up.
    const tagged = decodeAttribution((await cookies()).get(SOURCE_COOKIE)?.value);
    const source = tagged ?? { source: next.startsWith("/join/") ? "family_invite" : "direct", campaign: null, content: null };

    const h = await headers();
    const origin = h.get("origin") ?? siteUrl();
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${origin}/auth/confirm`,
        shouldCreateUser: true,
        data: { signup_source: source.source, signup_campaign: source.campaign, signup_content: source.content },
      },
    });
    if (error) {
      const tooMany = error.status === 429 || /rate limit/i.test(error.message);
      return {
        step: "email",
        email,
        error: tooMany
          ? "Too many tries. Please wait a minute, then try again."
          : "We couldn't send the email. Please check the address and try again.",
      };
    }
    return { step: "code", email };
  }

  // intent === "verify": the person typed the code from the email.
  const email = String(formData.get("email") ?? prev.email ?? "").trim().toLowerCase();
  const token = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (token.length < 6) {
    return { step: "code", email, error: "Please enter the code from the email." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    return {
      step: "code",
      email,
      error: "That code didn't work. Use the code from the newest email, or send a new one.",
    };
  }
  const store = await cookies();
  const next = safeNext(store.get(NEXT_COOKIE)?.value);
  store.delete(NEXT_COOKIE);
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

"use client";

import { useState } from "react";
import { SendIcon } from "@/components/Icons";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { track } from "@/components/Tracker";

export function InviteCard({
  link,
  familyName,
  senderName,
  familyId,
}: {
  link: string;
  familyName: string;
  senderName: string;
  familyId: string;
}) {
  const [copied, setCopied] = useState(false);
  const message = `${senderName} invited you to ${familyName} on FamJam — our private family space for photos and chat. Tap to join: ${link}`;
  // "sms:?&body=" opens the Messages app with the text filled in (works on iPhone and Android).
  const smsHref = `sms:?&body=${encodeURIComponent(message)}`;

  async function copy() {
    track("invite_sent", { method: "copy" }, familyId);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this invite link:", link);
    }
  }

  async function share() {
    if (navigator.share) {
      track("invite_sent", { method: "share" }, familyId);
      try {
        await navigator.share({ title: `Join ${familyName} on FamJam`, text: message });
      } catch {
        // Person closed the share sheet.
      }
    } else {
      copy();
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-[22px] bg-peach p-4">
      <h2 className="font-display text-[21px] font-semibold">Invite family by text</h2>
      <p>They tap the link and they&rsquo;re in. No app store, no password to remember.</p>
      <div className="flex flex-wrap gap-2">
        <a href={smsHref} onClick={() => track("invite_sent", { method: "text" }, familyId)} className={`${btnPrimary} flex-[1.4]`}>
          <SendIcon size={20} />
          Send a text invite
        </a>
        <button type="button" onClick={copy} className={`${btnSecondary} flex-1`}>
          {copied ? "Copied!" : "Copy link"}
        </button>
      </div>
      <button type="button" onClick={share} className="min-h-11 self-start font-bold text-ember underline underline-offset-4">
        Share another way (email, WhatsApp…)
      </button>
      <p className="break-all rounded-xl bg-white/70 px-3 py-2 text-[14px] text-muted">{link}</p>
    </section>
  );
}

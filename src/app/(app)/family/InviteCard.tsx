"use client";

import { useState } from "react";
import { SendIcon } from "@/components/Icons";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { track } from "@/components/Tracker";
import { useT } from "@/components/LangProvider";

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
  const t = useT();
  const [copied, setCopied] = useState(false);
  const message = t.family.inviteMessage(senderName, familyName, link);
  // "sms:?&body=" opens the Messages app with the text filled in (works on iPhone and Android).
  const smsHref = `sms:?&body=${encodeURIComponent(message)}`;

  async function copy() {
    track("invite_sent", { method: "copy" }, familyId);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t.family.copyPrompt, link);
    }
  }

  async function share() {
    if (navigator.share) {
      track("invite_sent", { method: "share" }, familyId);
      try {
        await navigator.share({ title: t.family.inviteShareTitle(familyName), text: message });
      } catch {
        // Person closed the share sheet.
      }
    } else {
      copy();
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-[22px] bg-peach p-4">
      <h2 className="font-display text-[21px] font-semibold">{t.family.inviteTitle}</h2>
      <p>{t.family.inviteBody}</p>
      <div className="flex flex-wrap gap-2">
        <a href={smsHref} onClick={() => track("invite_sent", { method: "text" }, familyId)} className={`${btnPrimary} flex-[1.4]`}>
          <SendIcon size={20} />
          {t.family.sendText}
        </a>
        <button type="button" onClick={copy} className={`${btnSecondary} flex-1`}>
          {copied ? t.family.copied : t.family.copyLink}
        </button>
      </div>
      <button type="button" onClick={share} className="min-h-11 self-start font-bold text-ember underline underline-offset-4">
        {t.family.shareOther}
      </button>
      <p className="break-all rounded-xl bg-white/70 px-3 py-2 text-[14px] text-muted">{link}</p>
    </section>
  );
}

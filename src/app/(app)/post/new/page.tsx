import type { Metadata } from "next";
import { requireFamily } from "@/lib/family";
import { challengeWeeks } from "@/lib/challenge";
import { Composer } from "./Composer";
import { getLang, getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).titles.share };
}

export default async function NewPostPage({ searchParams }: { searchParams: Promise<{ challenge?: string }> }) {
  const { challenge } = await searchParams;
  const { family, me } = await requireFamily();
  const prompt = challenge === "1" ? challengeWeeks(new Date(), await getLang(), family.kind).current.prompt : null;
  return <Composer familyId={family.id} familyName={family.name} myName={me.display_name} challengePrompt={prompt} />;
}

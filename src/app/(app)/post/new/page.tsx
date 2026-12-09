import type { Metadata } from "next";
import { requireFamily } from "@/lib/family";
import { Composer } from "./Composer";

export const metadata: Metadata = { title: "Share" };

export default async function NewPostPage() {
  const { family, me } = await requireFamily();
  return <Composer familyId={family.id} familyName={family.name} myName={me.display_name} />;
}

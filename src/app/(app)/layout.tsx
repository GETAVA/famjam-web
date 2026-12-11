import { BottomNav } from "@/components/BottomNav";
import { Tracker } from "@/components/Tracker";
import { PushKeeper } from "@/components/PushKeeper";
import { requireFamily } from "@/lib/family";
import { requireProfile } from "@/lib/profile";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { family } = await requireFamily();
  await requireProfile("/home");
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-24">
      {children}
      <BottomNav />
      <Tracker familyId={family.id} />
      <PushKeeper />
    </div>
  );
}

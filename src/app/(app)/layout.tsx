import { BottomNav } from "@/components/BottomNav";
import { requireFamily } from "@/lib/family";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireFamily();
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-24">
      {children}
      <BottomNav />
    </div>
  );
}

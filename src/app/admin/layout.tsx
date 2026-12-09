import type { Metadata } from "next";
import { requireAppAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAppAdmin();
  return <div className="min-h-dvh bg-cream">{children}</div>;
}

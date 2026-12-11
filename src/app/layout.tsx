import type { Metadata, Viewport } from "next";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/fredoka/500.css";
import "@fontsource/fredoka/600.css";
import "@fontsource/fredoka/700.css";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import { getLang } from "@/lib/i18n/server";
import { getActiveFamily } from "@/lib/family";

export const metadata: Metadata = {
  title: { default: "FamJam", template: "%s · FamJam" },
  description: "A private space for your family's photos, chat and memories.",
  applicationName: "FamJam",
  appleWebApp: { capable: true, title: "FamJam", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#F2640F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const kind = (await getActiveFamily().catch(() => null))?.family.kind ?? "family";
  return (
    <html lang={lang}>
      <body className="min-h-dvh antialiased">
        <LangProvider lang={lang} kind={kind}>
          {children}
        </LangProvider>
      </body>
    </html>
  );
}

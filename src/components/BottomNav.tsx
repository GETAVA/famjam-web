"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatIcon, DiceIcon, HomeIcon, PeopleIcon, PhotoIcon } from "./Icons";
import { useT } from "./LangProvider";

const tabs = [
  { href: "/home", key: "home", Icon: HomeIcon },
  { href: "/chat", key: "chat", Icon: ChatIcon },
  { href: "/memories", key: "memories", Icon: PhotoIcon },
  { href: "/games", key: "games", Icon: DiceIcon },
  { href: "/family", key: "family", Icon: PeopleIcon },
] as const;

export function BottomNav() {
  const path = usePathname();
  const t = useT();
  return (
    <nav
      aria-label={t.nav.main}
      className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white"
    >
      <ul className="mx-auto flex max-w-xl">
        {tabs.map(({ href, key, Icon }) => {
          const label = t.nav[key];
          const active = path === href || path.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] ${
                  active ? "font-extrabold text-ember" : "font-bold text-muted"
                }`}
              >
                <Icon />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

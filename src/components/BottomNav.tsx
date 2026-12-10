"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatIcon, DiceIcon, HomeIcon, PeopleIcon, PhotoIcon } from "./Icons";

const tabs = [
  { href: "/home", label: "Home", Icon: HomeIcon },
  { href: "/chat", label: "Chat", Icon: ChatIcon },
  { href: "/memories", label: "Memories", Icon: PhotoIcon },
  { href: "/games", label: "Games", Icon: DiceIcon },
  { href: "/family", label: "Family", Icon: PeopleIcon },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white"
    >
      <ul className="mx-auto flex max-w-xl">
        {tabs.map(({ href, label, Icon }) => {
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

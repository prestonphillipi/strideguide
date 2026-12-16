"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Footprints,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  User,
} from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { signOut } from "@/lib/actions/auth";
import { GUIDES } from "@/lib/nav";

const MAIN = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/ask", label: "Ask StrideGuide", short: "Ask", icon: MessageCircle },
  { href: "/runs", label: "Runs", icon: Activity },
  { href: "/shoes", label: "My Shoes", short: "Shoes", icon: Footprints },
];


function isActive(path: string, href: string) {
  return path === href || path.startsWith(href + "/");
}

export function Sidebar({ name }: { name: string }) {
  const path = usePathname();
  const link = (href: string, label: string, Icon: React.ElementType) => (
    <Link
      key={href}
      href={href}
      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
        isActive(path, href) ? "bg-accent text-white shadow-[0_4px_14px_rgb(255_90_31/0.3)]" : "text-muted hover:bg-surface-2 hover:text-ink"
      }`}
    >
      <Icon className="h-[18px] w-[18px]" />
      {label}
    </Link>
  );
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface px-4 py-5 md:flex">
      <div className="px-2">
        <Logo href="/dashboard" />
      </div>
      <nav className="mt-8 flex flex-1 flex-col gap-1 overflow-y-auto">
        {MAIN.map((m) => link(m.href, m.label, m.icon))}
        <p className="mb-1 mt-6 px-3 text-[11px] font-bold uppercase tracking-widest text-muted/80">Guides</p>
        {GUIDES.map((g) => link(g.href, g.label, g.icon))}
      </nav>
      <div className="mt-4 space-y-1 border-t border-line pt-4">
        {link("/profile", name || "Profile", User)}
        <div className="flex items-center justify-between">
          <ThemeToggle withLabel />
          <form action={signOut}>
            <button className="btn-ghost" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}

export function MobileTopBar() {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/85 px-4 py-3 backdrop-blur md:hidden">
      <Logo href="/dashboard" />
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <Link href="/profile" className="btn-ghost" aria-label="Profile">
          <User className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  const items = [...MAIN.map((m) => ({ ...m, label: m.short ?? m.label })), { href: "/more", label: "More", icon: Menu }];
  const moreActive = ["/more", "/guide", "/tools", "/profile"].some((p) => path.startsWith(p));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/more" ? moreActive : isActive(path, href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${active ? "text-accent" : "text-muted"}`}
              >
                <Icon className={`h-5 w-5 transition ${active ? "scale-110" : ""}`} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

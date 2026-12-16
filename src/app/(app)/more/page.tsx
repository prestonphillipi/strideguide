import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, LogOut, User } from "lucide-react";
import { GUIDES } from "@/lib/nav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { signOut } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "More" };

export default function MorePage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-extrabold">More</h1>
      <div>
        <p className="label">Guides & tools</p>
        <div className="card divide-y divide-line p-0">
          {GUIDES.map(({ href, label, icon: Icon, desc }) => (
            <Link key={href} href={href} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-surface-2">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-accent"><Icon className="h-5 w-5" /></div>
              <div className="flex-1">
                <p className="font-semibold">{label}</p>
                <p className="text-xs text-muted">{desc}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" />
            </Link>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Account</p>
        <div className="card divide-y divide-line p-0">
          <Link href="/profile" className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2">
            <User className="h-5 w-5 text-muted" /> <span className="flex-1 font-semibold">Profile & preferences</span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </Link>
          <div className="flex items-center justify-between px-2 py-1.5">
            <ThemeToggle withLabel />
          </div>
          <form action={signOut} className="px-2 py-1.5">
            <button className="btn-ghost text-bad"><LogOut className="h-4 w-4" /> Sign out</button>
          </form>
        </div>
      </div>
    </div>
  );
}

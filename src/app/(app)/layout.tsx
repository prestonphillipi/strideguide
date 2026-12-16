import { BottomNav, MobileTopBar, Sidebar } from "@/components/AppNav";
import { TzCookie } from "@/components/TzCookie";
import { getProfile } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  return (
    <div className="flex flex-1">
      <Sidebar name={profile.display_name ?? "Profile"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 md:py-8 lg:px-10">{children}</main>
      </div>
      <BottomNav />
      <TzCookie />
    </div>
  );
}

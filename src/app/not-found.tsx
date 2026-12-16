import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <LogoMark className="h-14 w-14" />
      <h1 className="mt-5 text-4xl font-extrabold">Off course</h1>
      <p className="mt-2 text-muted">We couldn&apos;t find that page. Let&apos;s get you back on route.</p>
      <Link href="/dashboard" className="btn-primary mt-6">Back to dashboard</Link>
    </div>
  );
}

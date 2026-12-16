import { CheckCircle2 } from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative text-white [&_span]:text-white"><Logo /></div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight">Every run, <span className="text-accent">dialed in.</span></h2>
          <ul className="mt-6 space-y-3 text-white/80">
            {["Shoe picks from your own rotation", "Head-to-toe layering for any weather", "Fueling & hydration you can measure", "Recovery routines built around you"].map((t) => (
              <li key={t} className="flex items-center gap-3"><CheckCircle2 className="h-5 w-5 text-accent" />{t}</li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/50">Rule-based guidance · no AI · no wearables required</p>
      </div>
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden"><Logo /></div>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 animate-rise">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="mb-7 mt-1.5 text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

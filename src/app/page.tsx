import Link from "next/link";
import { ArrowRight, Droplets, Footprints, HeartPulse, MessageCircle, Shirt, UtensilsCrossed } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

const FEATURES = [
  { icon: Footprints, title: "Shoe selection & rotation", text: "Get a pick from your own rotation for every workout, plus mileage tracking and replacement reminders." },
  { icon: Shirt, title: "Weather-smart layering", text: "Head-to-toe clothing for your temperature, conditions and effort, with safety warnings when it matters." },
  { icon: UtensilsCrossed, title: "Fueling & hydration", text: "Carbs, fluids and electrolytes before, during and after, based on published sports-nutrition guidelines." },
  { icon: HeartPulse, title: "Recovery & mobility", text: "Warm-ups, cooldowns and rest-day routines built around how your legs actually feel." },
  { icon: Droplets, title: "Sweat-rate calculator", text: "Measure your real fluid losses and get hydration advice that fits you." },
  { icon: MessageCircle, title: "Ask StrideGuide", text: "Ask in plain English. Rule-based answers use your profile, shoes and planned runs." },
];

export default function Landing() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="btn-ghost">Log in</Link>
          <Link href="/signup" className="btn-primary hidden sm:inline-flex">Get started</Link>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-10 md:grid-cols-2 md:pt-16">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
              <span className="h-2 w-2 rounded-full bg-accent" /> Your personal running assistant
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] sm:text-6xl">
              Run smarter.<br />
              <span className="text-accent">Every single stride.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              StrideGuide turns your profile, shoe rotation and planned runs into clear, personalized advice on what to wear, what to fuel with, and how to recover.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className="btn-primary px-6 py-3 text-base">
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login" className="btn-secondary px-6 py-3 text-base">I have an account</Link>
            </div>
            <p className="mt-4 text-xs text-muted">No smartwatch, paid apps or AI required. Everything runs on transparent rules.</p>
          </div>

          {/* Preview card */}
          <div className="animate-rise [animation-delay:120ms]">
            <div className="card relative mx-auto max-w-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Tomorrow · Long run</p>
                  <p className="mt-1 font-display text-3xl font-bold">10.0 mi</p>
                </div>
                <div className="rounded-2xl bg-accent-soft px-3 py-2 text-right">
                  <p className="text-xs text-muted">Feels like</p>
                  <p className="font-display text-xl font-bold text-accent">34°F</p>
                </div>
              </div>
              <div className="mt-5 space-y-3">
                {[
                  { i: Footprints, t: "Wear your Cloud Cruisers", s: "Max cushion for long miles" },
                  { i: Shirt, t: "Thermal base + wind jacket", s: "Dress like it's 44°F" },
                  { i: UtensilsCrossed, t: "Bring 3–4 gels + 1 spare", s: "30–60 g carbs per hour" },
                  { i: HeartPulse, t: "8-min cooldown routine", s: "Calves & hips first" },
                ].map(({ i: I, t, s }) => (
                  <div key={t} className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
                    <div className="grid h-9 w-9 place-items-center rounded-xl bg-surface text-accent"><I className="h-4 w-4" /></div>
                    <div>
                      <p className="text-sm font-semibold">{t}</p>
                      <p className="text-xs text-muted">{s}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5">
                <div className="flex justify-between text-xs text-muted"><span>Cloud Cruisers</span><span>312 / 400 mi</span></div>
                <div className="mt-1.5 h-2.5 rounded-full bg-surface-2"><div className="h-full w-[78%] rounded-full bg-warn" /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 pb-20">
        <h2 className="text-center text-3xl font-extrabold">Everything you need before you head out</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-muted">Built for runners of every level, from first 5K to ultra.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card transition hover:-translate-y-0.5">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-accent-soft text-accent"><Icon className="h-5 w-5" /></div>
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { signIn, signUp, type AuthState } from "@/lib/actions/auth";
import { FormMessage } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? signIn : signUp, null);
  return (
    <form action={action} className="space-y-4">
      {mode === "signup" && (
        <div>
          <label htmlFor="name" className="label">Name</label>
          <input id="name" name="name" className="input" autoComplete="given-name" required placeholder="Alex" />
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required placeholder="you@example.com" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={6}
          required
          placeholder="At least 6 characters"
        />
      </div>
      <FormMessage state={state} />
      <button className="btn-primary w-full py-3" disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {mode === "login" ? "Log in" : "Create account"}
      </button>
      <p className="text-center text-sm text-muted">
        {mode === "login" ? (
          <>New to StrideGuide? <Link href="/signup" className="font-semibold text-accent hover:underline">Create an account</Link></>
        ) : (
          <>Already have an account? <Link href="/login" className="font-semibold text-accent hover:underline">Log in</Link></>
        )}
      </p>
    </form>
  );
}

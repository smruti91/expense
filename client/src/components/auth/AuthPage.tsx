import { useState, type FormEvent } from "react";
import { LockKeyhole, Mail, ShieldCheck, User, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isDemoMode } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";

type Mode = "login" | "register";

export function AuthPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const error = useAuthStore((state) => state.error);
  const isLoading = useAuthStore((state) => state.status === "loading");
  const clearError = useAuthStore((state) => state.clearError);

  const switchMode = (next: Mode) => {
    setMode(next);
    clearError();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!email || !password || (mode === "register" && !name)) return;
    if (mode === "login") void login(email, password);
    else void register(name, email, password);
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-linear-to-br from-muted/60 via-background to-muted/40 px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-card shadow-xl ring-1 ring-foreground/10 md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-primary p-8 text-primary-foreground md:flex">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary-foreground/15">
              <Wallet className="size-5" />
            </span>
            <div>
              <p className="font-semibold">Paisa Tracker</p>
              <p className="text-xs opacity-70">Daily & event expenses</p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-3xl leading-tight font-semibold tracking-tight">
              Every rupee accounted for.
            </h2>
            <p className="text-sm leading-relaxed opacity-80">
              Track everyday spending and dedicated event budgets in one place —
              with charts, filters and a quick-add that takes seconds.
            </p>
            <div className="space-y-2 pt-2 text-sm">
              <p className="flex items-center gap-2">
                <ShieldCheck className="size-4" />
                Private, per-account data
              </p>
              <p className="flex items-center gap-2">
                <Wallet className="size-4" />
                All amounts in Indian Rupees
              </p>
            </div>
          </div>

          <p className="text-xs opacity-60">
            {isDemoMode ? "Demo mode — sign in is instant" : "Secure session cookies · 7 days"}
          </p>
        </div>

        <Card className="rounded-none border-0 shadow-none ring-0">
          <CardContent className="px-6 py-8 sm:px-10">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-tight">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "login"
                  ? "Sign in to pick up where you left off."
                  : "Start tracking in under a minute."}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              {mode === "register" && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-name">Full name</Label>
                  <div className="relative">
                    <User className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="auth-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Aarav Sharma"
                      autoComplete="name"
                      className="pl-8"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="auth-email">Email address</Label>
                <div className="relative">
                  <Mail className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="pl-8"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-password">Password</Label>
                <div className="relative">
                  <LockKeyhole className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={mode === "register" ? "At least 8 characters" : "Your password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    className="pl-8"
                    minLength={mode === "register" ? 8 : undefined}
                    required
                  />
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
                {isLoading
                  ? "Please wait…"
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "login" ? "New here?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(mode === "login" ? "register" : "login")}
                className="font-medium text-foreground underline underline-offset-4"
              >
                {mode === "login" ? "Create an account" : "Sign in instead"}
              </button>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

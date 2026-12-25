import { useState, type FormEvent } from "react";
import { ArrowLeft, Lock, Mail, Phone, User } from "lucide-react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";

import { loginAccount, signupUser } from "../lib/api";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [{ title: "Sign In or Sign Up | The Tip Top Homes" }],
  }),
  component: LoginPage,
});

const ADMIN_TOKEN_KEY = "orchids_admin_token";
export const USER_TOKEN_KEY = "orchids_user_token";
export const USER_PROFILE_KEY = "orchids_user_profile";

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (mode === "signup") {
        const res = await signupUser({ fullName, email, phone, password });
        sessionStorage.setItem(USER_TOKEN_KEY, res.token);
        sessionStorage.setItem(USER_PROFILE_KEY, JSON.stringify(res.user));
        navigate({ to: "/" });
        return;
      }

      const res = await loginAccount(email, password);
      if (res.role === "admin") {
        sessionStorage.setItem(ADMIN_TOKEN_KEY, res.token);
        navigate({ to: "/admin" });
      } else {
        sessionStorage.setItem(USER_TOKEN_KEY, res.token);
        sessionStorage.setItem(USER_PROFILE_KEY, JSON.stringify(res.user));
        navigate({ to: "/" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <img
            className="brand-logo mb-4"
            src="/orchids-logo.svg"
            alt="The Tip Top Homes"
            width="180"
            height="46"
          />
          <h1 className="font-serif text-3xl font-medium">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {mode === "login"
              ? "Sign in to manage your PG stay or continue booking."
              : "Sign up to quickly book rooms and track your stay."}
          </p>
        </div>

        {/* Toggle Tabs */}
        <div className="mt-6 grid grid-cols-2 rounded-full border border-border bg-muted/60 p-1">
          <button
            className={`rounded-full py-2 text-xs font-semibold transition-colors ${
              mode === "login"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
            type="button"
          >
            Sign In
          </button>
          <button
            className={`rounded-full py-2 text-xs font-semibold transition-colors ${
              mode === "signup"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
            type="button"
          >
            Sign Up
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    size={15}
                  />
                  <input
                    className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                    placeholder="e.g. Ananya Sharma"
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    size={15}
                  />
                  <input
                    className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                    placeholder="+91 98765 43210"
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                size={15}
              />
              <input
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                placeholder="you@example.com"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                size={15}
              />
              <input
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
                minLength={6}
                placeholder="Enter your password"
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <button
            className="button-primary w-full justify-center disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            to="/"
          >
            <ArrowLeft size={13} /> Back to The Tip Top Homes
          </Link>
        </div>
      </div>
    </div>
  );
}


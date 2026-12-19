import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { usePageMeta } from "@/hooks/usePageMeta";
import { api } from "@/lib/api";
import { extractApiErrorMessage } from "@/lib/apiError";

export default function ForgotPasswordPage() {
  usePageMeta(
    "Forgot Password | FSOCIETY",
    "Request a secure password reset link for your FSOCIETY account.",
    "/forgot-password",
  );
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const { data } = await api.post<{ message: string }>("/auth/forgot-password", {
        email: email.trim(),
      });
      setMessage(
        data?.message ||
          "If an account exists for that email, a password reset link has been sent.",
      );
    } catch (reason) {
      setError(extractApiErrorMessage(reason, "We couldn't start a password reset right now."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl py-12 sm:py-20">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-signal)]">
        FSOCIETY / ACCOUNT
      </p>
      <h1 className="mt-3 font-display text-4xl text-[var(--color-paper)]">Reset your password.</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-[var(--color-steel)]">
        Enter your account email and we’ll send a single-use link to choose a new password.
      </p>
      <form
        onSubmit={submit}
        className="mt-8 grid gap-5 rounded-3xl border border-white/10 bg-[var(--color-panel)] p-5 sm:p-8"
      >
        <label className="grid gap-2 text-sm text-[var(--color-steel)]">
          Email address
          <input
            required
            type="email"
            autoComplete="email"
            maxLength={255}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-12 rounded-xl border border-white/10 bg-[var(--color-void)] px-4 text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-[var(--color-signal)]">
            {error}
          </p>
        ) : null}
        {message ? (
          <p role="status" className="rounded-xl border border-white/10 bg-black/25 p-3 text-sm text-[var(--color-paper)]">
            {message}
          </p>
        ) : null}
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? "Sending link…" : "Send reset link"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-[var(--color-steel)]">
        Remembered it?{" "}
        <Link className="text-[var(--color-paper)] underline underline-offset-4" to="/sign-in">
          Back to sign in
        </Link>
      </p>
    </section>
  );
}

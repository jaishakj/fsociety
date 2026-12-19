import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { usePageMeta } from "@/hooks/usePageMeta";
import { api } from "@/lib/api";
import { extractApiErrorMessage } from "@/lib/apiError";
import { MIN_PASSWORD_LENGTH, passwordValidationRules } from "@/lib/passwordValidation";

export default function ResetPasswordPage() {
  usePageMeta(
    "Set New Password | FSOCIETY",
    "Set a new password for your FSOCIETY account.",
    "/reset-password",
  );
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") ?? "").trim();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("Reset token is missing. Please request a new reset link.");
      return;
    }
    const unmet = passwordValidationRules(password, confirm).find((rule) => !rule.met);
    if (unmet) {
      setError(
        unmet.id === "length"
          ? `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
          : "Passwords do not match.",
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/auth/reset-password", { token, new_password: password });
      setDone(true);
    } catch (reason) {
      setError(
        extractApiErrorMessage(
          reason,
          "Reset link is invalid or expired. Please request a new one.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl py-12 sm:py-20">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-signal)]">
        FSOCIETY / ACCOUNT
      </p>
      <h1 className="mt-3 font-display text-4xl text-[var(--color-paper)]">Set a new password.</h1>
      {done ? (
        <div className="mt-8 space-y-5 rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 sm:p-8">
          <p className="text-sm leading-6 text-[var(--color-paper)]">
            Your password has been updated. All previous sessions were signed out for your security.
          </p>
          <Link to="/sign-in" className="block">
            <Button className="w-full">Sign in with new password</Button>
          </Link>
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="mt-8 grid gap-5 rounded-3xl border border-white/10 bg-[var(--color-panel)] p-5 sm:p-8"
        >
          <label className="grid gap-2 text-sm text-[var(--color-steel)]">
            New password (min 12 characters)
            <input
              required
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="min-h-12 rounded-xl border border-white/10 bg-[var(--color-void)] px-4 text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
            />
          </label>
          <label className="grid gap-2 text-sm text-[var(--color-steel)]">
            Confirm new password
            <input
              required
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              className="min-h-12 rounded-xl border border-white/10 bg-[var(--color-void)] px-4 text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
            />
          </label>
          {error ? (
            <p role="alert" className="text-sm text-[var(--color-signal)]">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Updating…" : "Update password"}
          </Button>
        </form>
      )}
    </section>
  );
}

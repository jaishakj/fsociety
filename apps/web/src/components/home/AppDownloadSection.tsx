import { ArrowDownToLine, Smartphone } from "lucide-react";

const ANDROID_APK_URL =
  "https://github.com/jaishakj/fsociety-app/releases/download/android-apk-v0.16/fsociety-debug-arm64.apk";

export function AppDownloadSection() {
  return (
    <section
      aria-labelledby="android-app-heading"
      className="relative z-10 mt-16 overflow-hidden rounded-3xl border border-[var(--color-signal)]/25 bg-[var(--color-panel)] px-6 py-8 sm:px-10 sm:py-10"
    >
      <div
        className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-[var(--color-signal)]/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-8 -top-16 h-44 w-44 rounded-full border border-[var(--color-signal)]/10"
        aria-hidden="true"
      />

      <div className="relative grid gap-7 md:grid-cols-[1fr_auto] md:items-center">
        <div className="flex items-start gap-4 sm:gap-5">
          <span className="mt-1 grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[var(--color-signal)]/25 bg-[var(--color-signal)]/10 text-[var(--color-signal)] sm:h-14 sm:w-14">
            <Smartphone size={24} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-signal)]">
              FSOCIETY / ANDROID APP
            </p>
            <h2
              id="android-app-heading"
              className="mt-2 font-display text-3xl leading-tight text-[var(--color-paper)] sm:text-4xl"
            >
              The collection, one tap away.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--color-steel)]">
              Get the FSOCIETY Android app and take your next style discovery with you.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:items-start md:items-end">
          <a
            href={ANDROID_APK_URL}
            download="fsociety-debug-arm64.apk"
            aria-label="Download the FSOCIETY Android app for ARM64"
            className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[var(--color-signal)] px-6 text-sm font-semibold text-[var(--color-void)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-signal)] sm:min-w-64"
          >
            <ArrowDownToLine size={18} strokeWidth={2} aria-hidden="true" />
            Download Android app
          </a>
          <p className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-steel)] sm:text-left md:text-right">
            Android <span aria-hidden="true">·</span> ARM64 APK
          </p>
        </div>
      </div>
    </section>
  );
}

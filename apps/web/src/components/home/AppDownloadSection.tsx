import { ArrowDownToLine, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

const GITHUB_RELEASES_API =
  "https://api.github.com/repos/jaishakj/fsociety-app/releases?per_page=10";
const FALLBACK_APK_URL =
  "https://github.com/jaishakj/fsociety-app/releases/latest/download/fsociety-release-arm64.apk";
const FALLBACK_APK_FILENAME = "fsociety-release-arm64.apk";
const CACHE_KEY = "fsociety.android_apk_release.v1";
const CACHE_TTL_MS = 5 * 60 * 1000;

interface ReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface GitHubRelease {
  tag_name?: string;
  name?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: ReleaseAsset[];
}

interface ResolvedApk {
  url: string;
  filename: string;
  version: string | null;
}

function pickApkAsset(assets: ReleaseAsset[] = []): ReleaseAsset | undefined {
  const apkAssets = assets.filter(
    (asset) =>
      typeof asset.name === "string" &&
      asset.name.toLowerCase().endsWith(".apk") &&
      typeof asset.browser_download_url === "string" &&
      asset.browser_download_url.startsWith("https://"),
  );

  return (
    apkAssets.find((asset) => asset.name?.toLowerCase() === FALLBACK_APK_FILENAME) ??
    apkAssets.find((asset) => /release.*arm64.*\.apk$/i.test(asset.name ?? "")) ??
    apkAssets.find((asset) => /release.*\.apk$/i.test(asset.name ?? "")) ??
    apkAssets[0]
  );
}

function extractVersionLabel(tagName?: string, releaseName?: string): string | null {
  const source = `${tagName ?? ""} ${releaseName ?? ""}`;
  const match = source.match(/v\d+(?:\.\d+)*/i);
  return match ? match[0].toLowerCase() : null;
}

function resolveLatestApk(releases: GitHubRelease[]): ResolvedApk | null {
  const stable = releases.filter((release) => !release.draft && !release.prerelease);
  const candidates = [...stable, ...releases.filter((release) => !release.draft && release.prerelease)];

  for (const release of candidates) {
    const asset = pickApkAsset(release.assets);
    if (asset?.browser_download_url && asset.name) {
      return {
        url: asset.browser_download_url,
        filename: asset.name,
        version: extractVersionLabel(release.tag_name, release.name),
      };
    }
  }

  return null;
}

function readCachedApk(): ResolvedApk | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ResolvedApk> & { fetchedAt?: number };
    if (
      typeof parsed.fetchedAt === "number" &&
      Date.now() - parsed.fetchedAt < CACHE_TTL_MS &&
      typeof parsed.url === "string" &&
      typeof parsed.filename === "string"
    ) {
      return {
        url: parsed.url,
        filename: parsed.filename,
        version: typeof parsed.version === "string" ? parsed.version : null,
      };
    }
  } catch {
    // Ignore storage errors in private browsing or restricted contexts.
  }
  return null;
}

function writeCachedApk(apk: ResolvedApk): void {
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...apk, fetchedAt: Date.now() }));
  } catch {
    // Ignore storage errors in private browsing or restricted contexts.
  }
}

function AndroidLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <g transform="translate(0 0.75)">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24c-1.39-.63-2.92-.91-4.47-.91s-3.08.28-4.47.91L5.65 5.67c-.19-.29-.55-.38-.84-.22-.3.16-.42.54-.26.85l1.84 3.18C4.08 11.17 2.52 13.78 2.18 17h19.64c-.34-3.22-1.9-5.83-4.22-7.52zM7 14c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm10 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"
        />
      </g>
    </svg>
  );
}

export function AppDownloadSection() {
  const [apk, setApk] = useState<ResolvedApk>(() => {
    const cached = typeof window !== "undefined" ? readCachedApk() : null;
    return (
      cached ?? {
        url: FALLBACK_APK_URL,
        filename: FALLBACK_APK_FILENAME,
        version: null,
      }
    );
  });

  useEffect(() => {
    if (readCachedApk()) return;

    const controller = new AbortController();

    fetch(GITHUB_RELEASES_API, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<GitHubRelease[]>) : null))
      .then((releases) => {
        if (!Array.isArray(releases)) return;
        const resolved = resolveLatestApk(releases);
        if (!resolved) return;
        setApk(resolved);
        writeCachedApk(resolved);
      })
      .catch(() => {
        // Keep the GitHub latest-release permalink fallback if the API request fails.
      });

    return () => controller.abort();
  }, []);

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
              Get the FSOCIETY Android app as a direct APK download (not via Play Store).
            </p>
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:items-start md:items-end">
          <a
            href={apk.url}
            download={apk.filename}
            data-cursor
            aria-label="Download the FSOCIETY Android app for ARM64"
            className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-full bg-[var(--color-signal)] px-6 text-sm font-semibold text-[var(--color-void)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-signal)] sm:min-w-64"
          >
            <AndroidLogo className="h-5 w-5 shrink-0" />
            <span>Download Android app</span>
            <ArrowDownToLine size={16} strokeWidth={2.2} className="shrink-0 opacity-85" aria-hidden="true" />
          </a>
          <p className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-steel)] sm:text-left md:text-right">
            Direct APK download <span aria-hidden="true">·</span> Android ARM64
            {apk.version ? (
              <>
                {" "}
                <span aria-hidden="true">·</span> {apk.version}
              </>
            ) : null}
          </p>
        </div>
      </div>
    </section>
  );
}

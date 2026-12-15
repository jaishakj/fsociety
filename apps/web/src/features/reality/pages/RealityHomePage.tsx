import { Flame, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { DepthStackHero } from "@/components/hero/DepthStackHero";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useRealityProgressStore } from "@/stores/realityProgressStore";
import { ConceptCard } from "../components/ConceptCard";
import { useConcepts, useDomains } from "../hooks/useReality";

export default function RealityHomePage() {
  usePageMeta(
    "Human Reality | FSOCIETY",
    "Source-backed concepts mapping how people and society work.",
    "/reality",
  );

  const { data: domains } = useDomains();
  const { data: concepts } = useConcepts({ page: 1 });
  const readSlugs = useRealityProgressStore((state) => state.readSlugs);
  const streakDays = useRealityProgressStore((state) => state.streakDays);

  const conceptOfTheDay = useMemo(() => {
    const list = concepts?.items ?? [];
    if (list.length === 0) return null;
    const dayIndex = Math.floor(Date.now() / 86_400_000);
    return list[dayIndex % list.length];
  }, [concepts?.items]);

  return (
    <div className="pb-24">
      <DepthStackHero
        eyebrow="Human Reality"
        title="KNOW REAL"
        subtitle="A source-backed map of how people and the world actually work. Concepts, not opinions, every claim traces back to a source, every evidence level stated plainly."
        imageUrl="/reality-hero.jpg"
        specs={[
          { label: "Topics", value: String(domains?.length ?? 9) },
          { label: "Concepts", value: `${concepts?.total ?? 140}+` },
        ]}
      />

      {/* Real reading progress & Concept of the Day */}
      <section className="mt-10 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        {conceptOfTheDay ? (
          <Link
            to={`/reality/concepts/${conceptOfTheDay.slug}`}
            data-cursor
            className="group rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 transition-colors hover:border-[var(--color-signal)]/50"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-signal)]">
              <Sparkles size={12} aria-hidden="true" /> Concept of the day
            </span>
            <h2 className="mt-2 font-display text-2xl text-[var(--color-paper)] group-hover:text-[var(--color-signal)]">
              {conceptOfTheDay.title}
            </h2>
            <p className="mt-2 line-clamp-2 text-sm text-[var(--color-steel)]">
              {conceptOfTheDay.summary}
            </p>
            <span className="mt-3 inline-block text-xs text-[var(--color-paper)] underline underline-offset-4">
              Read concept &rarr;
            </span>
          </Link>
        ) : null}

        <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-steel)]">
              Your reading loop
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-signal)]/15 px-2.5 py-0.5 font-mono text-xs text-[var(--color-signal)]">
              <Flame size={12} aria-hidden="true" /> {streakDays}d streak
            </span>
          </div>
          <div className="mt-4">
            <p className="font-display text-3xl text-[var(--color-paper)]">{readSlugs.length}</p>
            <p className="mt-1 text-xs text-[var(--color-steel)]">
              {readSlugs.length === 1 ? "concept" : "concepts"} read in this browser. Saved locally—no pressure or fake timers.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/reality/topics" data-cursor className="rounded-full bg-[var(--color-signal)] px-4 py-2 text-xs font-medium text-[var(--color-void)]">
              Browse topics
            </Link>
            <Link to="/reality/concepts" data-cursor className="rounded-full border border-white/15 px-4 py-2 text-xs text-[var(--color-paper)]">
              All concepts
            </Link>
          </div>
        </div>
      </section>

      {domains && domains.length > 0 ? (
        <section className="mt-14">
          <h2 className="font-display text-2xl text-[var(--color-paper)]">Topics</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            {domains.map((domain) => (
              <Link
                key={domain.id}
                to={`/reality/topics/${domain.slug}`}
                data-cursor
                className="rounded-full border border-white/10 bg-[var(--color-panel)] px-4 py-2 text-sm text-[var(--color-steel)] hover:text-[var(--color-paper)]"
              >
                {domain.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-16">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl text-[var(--color-paper)]">Recent concepts</h2>
          <Link to="/reality/concepts" data-cursor className="text-sm text-[var(--color-steel)]">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(concepts?.items ?? []).map((concept) => (
            <ConceptCard key={concept.id} concept={concept} />
          ))}
        </div>
      </section>
    </div>
  );
}

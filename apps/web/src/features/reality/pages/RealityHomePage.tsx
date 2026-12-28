import { Flame, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { DepthStackHero } from "@/components/hero/DepthStackHero";
import { MotionNumber, MotionRing, MotionTally } from "@/components/motion/MotionNumber";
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
            className="group rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-6 transition-colors hover:border-[var(--ink-soft)]"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--orange-deep)]">
              <Sparkles size={12} aria-hidden="true" /> Concept of the day
            </span>
            <h2 className="mt-2 font-display text-2xl text-[var(--ink)] group-hover:text-[var(--orange-deep)]">
              {conceptOfTheDay.title}
            </h2>
            <p className="mt-2 line-clamp-2 text-sm text-[var(--ink-soft)]">
              {conceptOfTheDay.summary}
            </p>
            <span className="mt-3 inline-block text-xs font-medium text-[var(--ink)] underline decoration-[var(--orange)] underline-offset-4">
              Read concept &rarr;
            </span>
          </Link>
        ) : null}

        <div className="flex flex-col justify-between rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
              Your reading loop
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--orange-tint)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--orange-deep)]">
              <Flame size={12} aria-hidden="true" /> <MotionNumber value={streakDays} variant="flip" grouping={false} />d streak
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-display text-3xl text-[var(--ink)]">
                <MotionNumber value={readSlugs.length} variant="count-up" grouping={false} />
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {readSlugs.length === 1 ? "concept" : "concepts"} read in this browser. Saved locally—no pressure or fake timers.
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <MotionTally filled={Math.min(7, streakDays)} total={7} label={`${streakDays} day streak`} />
                <span className="font-mono text-[11px] text-[var(--muted)]">7-day rhythm</span>
              </div>
            </div>
            <MotionRing
              progress={(concepts?.total ?? 0) > 0 ? Math.min(1, readSlugs.length / (concepts?.total ?? 1)) : 0}
              size={60}
              stroke={4}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/reality/topics" data-cursor className="rounded-[6px] bg-[var(--orange)] px-4 py-2 text-xs font-semibold text-[#F7F4EA] transition-colors hover:bg-[var(--orange-deep)]">
              Browse topics
            </Link>
            <Link to="/reality/concepts" data-cursor className="rounded-[6px] border border-[var(--line)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-soft)]">
              All concepts
            </Link>
          </div>
        </div>
      </section>

      {domains && domains.length > 0 ? (
        <section className="mt-14 border-t border-[var(--line)] pt-10">
          <h2 className="font-display text-2xl text-[var(--ink)]">Topics</h2>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {domains.map((domain) => (
              <Link
                key={domain.id}
                to={`/reality/topics/${domain.slug}`}
                data-cursor
                className="rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] px-4 py-2 text-sm text-[var(--ink-soft)] transition-colors hover:border-[var(--ink-soft)] hover:text-[var(--ink)]"
              >
                {domain.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-16 border-t border-[var(--line)] pt-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl text-[var(--ink)]">Recent concepts</h2>
          <Link to="/reality/concepts" data-cursor className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink-soft)] hover:text-[var(--orange-deep)]">
            View all ↗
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

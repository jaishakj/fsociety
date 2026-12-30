import { Flame, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { DepthStackHero } from "@/components/hero/DepthStackHero";
import { MotionNumber, MotionRing, MotionTally } from "@/components/motion/MotionNumber";
import { RevealBlock, RevealHeading, SpecimenRule } from "@/components/motion/ScrollPrimitives";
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

  const totalConcepts = concepts?.total ?? 0;
  const progressRatio = totalConcepts > 0 ? Math.min(1, readSlugs.length / totalConcepts) : 0;

  return (
    <div className="pb-16">
      <DepthStackHero
        eyebrow="Human Reality"
        title="Knowledge made"
        italicAccent="real."
        subtitle="A source-backed map of how people and the world actually work. Concepts, not opinions — every claim traces back to a source, every evidence level stated plainly."
        imageUrl="/reality-hero.jpg"
        specs={[
          { label: "Topics", value: domains?.length ? String(domains.length) : "—" },
          { label: "Concepts", value: totalConcepts > 0 ? String(totalConcepts) : "—" },
        ]}
      />

      {/* Reading progress & Concept of the Day — full reel motion vocabulary */}
      <section className="mt-8 grid gap-4 md:grid-cols-[1.35fr_1fr]">
        {conceptOfTheDay ? (
          <Link
            to={`/reality/concepts/${conceptOfTheDay.slug}`}
            data-cursor
            className="group rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-6 transition-colors hover:border-[var(--fg-line-strong)]"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
              <Sparkles size={12} aria-hidden="true" /> Concept of the day
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--fg)] group-hover:text-[var(--fg-accent)]">
              {conceptOfTheDay.title}
            </h2>
            <p className="mt-2 line-clamp-2 text-sm text-[var(--fg-soft)]">
              {conceptOfTheDay.summary}
            </p>
            <span className="mt-3 inline-block text-xs font-semibold text-[var(--fg)] underline decoration-[#FF4D14] underline-offset-4">
              Read concept &rarr;
            </span>
          </Link>
        ) : null}

        <div className="flex flex-col justify-between rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--fg-muted)]">
              Your reading loop
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--color-signal-dim)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--fg-accent)]">
              <Flame size={12} aria-hidden="true" />
              <MotionNumber value={streakDays} variant="flip" grouping={false} />d streak
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-display text-4xl font-semibold text-[var(--fg)] tabular-nums">
                <MotionNumber value={readSlugs.length} variant="count-up" grouping={false} />
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                {readSlugs.length === 1 ? "concept" : "concepts"} read in this browser. Saved locally.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <MotionTally filled={Math.min(7, streakDays)} total={7} label={`${streakDays} day streak`} />
                <span className="font-mono text-[11px] text-[var(--fg-muted)]">7-day rhythm</span>
              </div>
            </div>
            <MotionRing
              progress={progressRatio}
              size={64}
              stroke={4}
              label={`${Math.round(progressRatio * 100)}%`}
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              to="/reality/topics"
              data-cursor
              className="rounded-[6px] bg-[#FF4D14] px-4 py-2 text-xs font-bold text-[#171512] transition-colors hover:bg-[#E03E09]"
            >
              Browse topics
            </Link>
            <Link
              to="/reality/concepts"
              data-cursor
              className="rounded-[6px] border border-[var(--fg-line-strong)] bg-[var(--surface-bg)] px-4 py-2 text-xs font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--surface-well)]"
            >
              All concepts
            </Link>
          </div>
        </div>
      </section>

      {domains && domains.length > 0 ? (
        <section className="mt-12 pt-8">
          <SpecimenRule className="mb-8" />
          <RevealHeading>
            <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">Topics</h2>
          </RevealHeading>
          <RevealBlock delay={0.05} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {domains.map((domain) => (
              <Link
                key={domain.id}
                to={`/reality/topics/${domain.slug}`}
                className="flex min-h-10 items-center rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-medium text-[var(--fg-soft)] transition-colors hover:border-[var(--fg-line-strong)] hover:text-[var(--fg)]"
              >
                {domain.name}
              </Link>
            ))}
          </RevealBlock>
        </section>
      ) : null}

      <section className="mt-12 pt-8">
        <SpecimenRule className="mb-8" />
        <div className="mb-6 flex items-center justify-between">
          <RevealHeading>
            <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">Explore concepts</h2>
          </RevealHeading>
          <Link
            to="/reality/concepts"
            className="link-sweep font-mono text-xs font-medium uppercase tracking-[0.1em] text-[var(--fg-soft)] hover:text-[var(--fg-accent)]"
          >
            View all ↗
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(concepts?.items ?? []).map((concept) => (
            <ConceptCard key={concept.id} concept={concept} />
          ))}
        </div>
      </section>
    </div>
  );
}

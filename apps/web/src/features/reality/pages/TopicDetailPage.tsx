import { motion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

import { RealityGridSkeleton } from "@/components/feedback/Skeleton";
import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { ConceptCard } from "../components/ConceptCard";
import { useConcepts, useDomains } from "../hooks/useReality";

export default function TopicDetailPage() {
  const { slug } = useParams();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { data: domains } = useDomains();
  const { data: concepts, isLoading } = useConcepts({ domain: slug, page: 1 });
  const showSkeleton = useDelayedLoading(isLoading, 200);

  const currentIndex = domains ? domains.findIndex((d) => d.slug === slug) : -1;
  const domain = currentIndex >= 0 && domains ? domains[currentIndex] : undefined;
  const prevTopic = currentIndex > 0 && domains ? domains[currentIndex - 1] : null;
  const nextTopic =
    currentIndex >= 0 && domains && currentIndex < domains.length - 1
      ? domains[currentIndex + 1]
      : null;

  const slideDir = (location.state as { slideDir?: 1 | -1 } | null)?.slideDir ?? 0;

  usePageMeta(
    domain ? `${domain.name} | Reality | FSOCIETY` : "Topic | Reality | FSOCIETY",
    domain?.description || "Explore published concepts in this Reality topic.",
    slug ? `/reality/topics/${slug}` : "/reality/topics",
  );

  // Move keyboard focus to the new step heading when switching between topics
  useEffect(() => {
    if (slideDir !== 0 && domain) {
      headingRef.current?.focus();
    }
  }, [domain, slideDir, slug]);

  return (
    <motion.div
      key={slug}
      initial={
        reduceMotion || slideDir === 0
          ? false
          : { opacity: 0.35, x: slideDir > 0 ? 28 : -28 }
      }
      animate={{ opacity: 1, x: 0 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
      }
      className="py-10 pb-24"
    >
      <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
        <Link to="/reality" className="link-sweep hover:underline">
          Reality
        </Link>{" "}
        /{" "}
        <Link to="/reality/topics" className="link-sweep hover:underline">
          Topics
        </Link>
      </p>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-2 font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--fg)] outline-none sm:text-4xl"
      >
        {domain?.name ?? "Topic"}
      </h1>
      {domain?.description ? (
        <p className="mt-2 max-w-[60ch] text-[var(--fg-soft)]">{domain.description}</p>
      ) : null}

      <div className="mt-10" aria-busy={isLoading || undefined}>
        {showSkeleton ? (
          <>
            <span className="sr-only">Loading concepts…</span>
            <RealityGridSkeleton count={6} />
          </>
        ) : isLoading ? (
          <div className="min-h-[300px]" aria-hidden="true" />
        ) : (concepts?.items ?? []).length === 0 ? (
          <p className="text-sm text-[var(--fg-muted)]">
            No published concepts in this topic yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {concepts!.items.map((concept) => (
              <ConceptCard key={concept.id} concept={concept} />
            ))}
          </div>
        )}
      </div>

      {prevTopic || nextTopic ? (
        <nav
          aria-label="Adjacent Reality topics"
          className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--fg-line)] pt-6"
        >
          {prevTopic ? (
            <Link
              to={`/reality/topics/${prevTopic.slug}`}
              state={{ slideDir: -1 }}
              className="inline-flex min-h-11 items-center gap-2 rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-4 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[#FF4D14]"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{prevTopic.name}</span>
            </Link>
          ) : (
            <span />
          )}
          {nextTopic ? (
            <Link
              to={`/reality/topics/${nextTopic.slug}`}
              state={{ slideDir: 1 }}
              className="inline-flex min-h-11 items-center gap-2 rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-4 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[#FF4D14]"
            >
              <span>{nextTopic.name}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
        </nav>
      ) : null}
    </motion.div>
  );
}

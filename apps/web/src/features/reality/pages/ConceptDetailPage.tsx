import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { Link, useParams } from "react-router-dom";

import { Skeleton, TextRowsSkeleton } from "@/components/feedback/Skeleton";
import { FloatingSelectionToolbar } from "@/components/interactions/FloatingSelectionToolbar";
import { ProductGrid } from "@/components/product/ProductGrid";
import { StateMessage } from "@/components/ui/StateMessage";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useProducts } from "@/hooks/useProducts";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useRealityProgressStore } from "@/stores/realityProgressStore";
import { ConceptCard } from "../components/ConceptCard";
import { ConceptSections } from "../components/ConceptSections";
import { SourceList } from "../components/SourceList";
import { useConcept, useRelatedConcepts } from "../hooks/useReality";

const EVIDENCE_LABEL: Record<string, string> = {
  well_established: "Well established",
  supported: "Supported",
  mixed: "Mixed evidence",
  speculative: "Speculative",
  not_applicable: "Not applicable",
};

export default function ConceptDetailPage() {
  const { slug } = useParams();
  const { data: concept, isLoading, isError } = useConcept(slug);
  const { data: related } = useRelatedConcepts(slug);
  const { data: storeProducts } = useProducts({ page: 1, page_size: 24, sort: "newest" }, Boolean(concept));
  const recordConceptRead = useRealityProgressStore((state) => state.recordConceptRead);
  const contentRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const articleJsonLd = useMemo(() => {
    if (!concept) return null;
    return {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: concept.title,
      description: concept.summary,
    };
  }, [concept]);

  usePageMeta(
    concept ? `${concept.title} | Human Reality · FSOCIETY` : "Concept | FSOCIETY",
    concept?.summary || "Source-backed concepts from Human Reality.",
    slug ? `/reality/concepts/${slug}` : "/reality/concepts",
    { type: "article", jsonLd: articleJsonLd },
  );

  useEffect(() => {
    if (concept?.slug) recordConceptRead(concept.slug);
  }, [concept?.slug, recordConceptRead]);

  const wearThisIdea = useMemo(() => {
    const items = storeProducts?.items ?? [];
    if (!concept || items.length === 0) return [];
    const tokens = `${concept.title} ${concept.summary} ${concept.tags.join(" ")}`.toLowerCase();
    const inStock = items.filter((p) => p.stock > 0);
    const prioritized = inStock.filter((p) => {
      const hay = `${p.name} ${p.description ?? ""}`.toLowerCase();
      return (tokens.includes("identity") && hay.includes("midnight")) ||
        (tokens.includes("status") && hay.includes("silk")) ||
        hay.includes("dress");
    });
    return (prioritized.length >= 3 ? prioritized : inStock).slice(0, 3);
  }, [concept, storeProducts?.items]);

  if (isLoading || isError || !concept) {
    return (
      <AnimatePresence mode="wait" initial={false}>
        {isLoading ? (
          <motion.div
            key="loading"
            initial={false}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.16 }}
            className="pb-24"
            aria-busy="true"
          >
            <div className="mt-6 rounded-[32px] border border-white/10 bg-[var(--color-panel)] px-6 py-16 md:px-16">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-5 h-12 w-3/4 max-w-xl" />
              <div className="mt-6 max-w-xl">
                <TextRowsSkeleton rows={3} />
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="error"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.2 }}
          >
            <StateMessage
              title="Concept not found"
              description="This concept may have moved or is temporarily unavailable."
              action={
                <Link to="/reality" data-cursor className="text-[var(--color-signal)] underline">
                  Back to Reality
                </Link>
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <div ref={contentRef} className="pb-24">
      <FloatingSelectionToolbar containerRef={contentRef} />
      <section className="mt-6 rounded-[32px] border border-white/10 bg-[var(--color-panel)] px-6 py-16 md:px-16">
        <Link
          to={`/reality/topics/${concept.domain.slug}`}
          data-cursor
          className="text-sm text-[var(--color-signal)] hover:underline"
        >
          {concept.domain.name}
        </Link>
        <h1 className="font-display mt-4 max-w-2xl text-4xl text-[var(--color-paper)] md:text-5xl">
          {concept.title}
        </h1>
        <p className="mt-4 max-w-xl text-[var(--color-steel)]">{concept.summary}</p>

        <div className="mt-8 flex flex-wrap gap-3 text-sm">
          <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-[var(--color-signal)]">
            Evidence: {EVIDENCE_LABEL[concept.evidence_level] ?? concept.evidence_level}
          </span>
          <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-[var(--color-steel)]">
            {concept.difficulty}
          </span>
          <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-[var(--color-steel)]">
            {concept.estimated_reading_minutes} min read
          </span>
        </div>

        {concept.tags.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {concept.tags.map((tag) => (
              <span key={tag} className="font-mono text-xs text-[var(--color-steel)]">
                #{tag}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-[2fr_1fr]">
        <div>
          <ConceptSections sections={concept.sections} />
        </div>

        <aside>
          <h2 className="font-display text-lg text-[var(--color-paper)]">Sources</h2>
          <SourceList sources={concept.sources} />
        </aside>
      </div>

      {wearThisIdea.length > 0 ? (
        <section className="mt-16 border-t border-white/10 pt-12">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-signal)]">
                Reality × Storefront
              </p>
              <h2 className="mt-2 font-display text-2xl text-[var(--color-paper)]">Wear this idea</h2>
            </div>
            <Link to="/shop" data-cursor className="text-sm text-[var(--color-steel)] hover:text-[var(--color-paper)]">
              Explore shop
            </Link>
          </div>
          <ProductGrid products={wearThisIdea} />
        </section>
      ) : null}

      {related && related.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-display text-2xl text-[var(--color-paper)]">Related concepts</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map(({ relation_type, concept: relatedConcept }) => (
              <div key={relatedConcept.id}>
                <span className="text-xs text-[var(--color-steel)]">
                  {relation_type.replace(/_/g, " ")}
                </span>
                <div className="mt-1">
                  <ConceptCard concept={relatedConcept} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

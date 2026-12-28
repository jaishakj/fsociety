import { Link } from "react-router-dom";

import type { ConceptSummary } from "../types/reality";

const EVIDENCE_LABEL: Record<string, string> = {
  well_established: "Well established",
  supported: "Supported",
  mixed: "Mixed evidence",
  speculative: "Speculative",
  not_applicable: "N/A",
};

export function ConceptCard({ concept }: { concept: ConceptSummary }) {
  return (
    <Link
      to={`/reality/concepts/${concept.slug}`}
      data-cursor
      className="block rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-6 transition-colors hover:border-[var(--ink-soft)]"
    >
      <div className="flex flex-wrap items-center gap-x-2 font-mono text-xs text-[var(--muted)]">
        <span>{concept.domain.name}</span>
        <span aria-hidden="true">/</span>
        <span>{concept.difficulty}</span>
      </div>
      <h3 className="font-display mt-3 text-xl text-[var(--ink)]">{concept.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-[var(--ink-soft)]">{concept.summary}</p>
      <div className="mt-4 flex flex-wrap gap-2 font-mono text-xs">
        <span className="rounded-[4px] bg-[var(--orange-tint)] px-2 py-0.5 font-medium text-[var(--orange-deep)]">
          {EVIDENCE_LABEL[concept.evidence_level] ?? concept.evidence_level}
        </span>
        <span className="rounded-[4px] border border-[var(--line)] bg-[var(--paper)] px-2 py-0.5 text-[var(--muted)]">
          {concept.estimated_reading_minutes} min read
        </span>
      </div>
    </Link>
  );
}

import { Link } from "react-router-dom";

import type { ConceptSummary } from "../types/reality";

const EVIDENCE_LABEL: Record<string, string> = {
  well_established: "Well established",
  supported: "Supported",
  mixed: "Mixed evidence",
  speculative: "Speculative",
};

export function ConceptCard({ concept }: { concept: ConceptSummary }) {
  const evidence = EVIDENCE_LABEL[concept.evidence_level];

  return (
    <Link
      to={`/reality/concepts/${concept.slug}`}
      className="block rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--fg-line-strong)]"
    >
      <div className="flex flex-wrap items-center gap-x-2 font-mono text-xs text-[var(--fg-muted)]">
        <span>{concept.domain.name}</span>
        <span aria-hidden="true">/</span>
        <span>{concept.difficulty}</span>
      </div>
      <h3 className="mt-2.5 text-lg font-semibold leading-snug text-[var(--fg)]">{concept.title}</h3>
      <p className="mt-1.5 line-clamp-3 text-sm text-[var(--fg-soft)]">{concept.summary}</p>
      <div className="mt-4 flex flex-wrap gap-2 font-mono text-xs">
        {evidence ? (
          <span className="rounded-[4px] bg-[var(--color-signal-dim)] px-2 py-0.5 font-semibold text-[var(--fg-accent)]">
            {evidence}
          </span>
        ) : null}
        <span className="rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-bg)] px-2 py-0.5 text-[var(--fg-muted)]">
          {concept.estimated_reading_minutes} min read
        </span>
      </div>
    </Link>
  );
}

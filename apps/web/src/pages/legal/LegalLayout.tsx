import type { ReactNode } from "react";

export interface LegalSection {
  title: string;
  content: ReactNode;
}

export function LegalLayout({ title, updated, sections }: { title: string; updated: string; sections: LegalSection[] }) {
  return (
    <article className="mx-auto max-w-[68ch] py-12 pb-20 sm:py-16">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
        FSOCIETY / Information
      </p>
      <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-[-0.025em] text-[var(--fg)] sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 font-mono text-xs text-[var(--fg-muted)]">Last updated: {updated}</p>
      <div className="mt-8 space-y-9 border-t border-[var(--fg-line)] pt-8">
        {sections.map((section, index) => (
          <section key={section.title}>
            <h2 className="text-lg font-bold tracking-[-0.015em] text-[var(--fg)] sm:text-xl">
              <span className="mr-2 font-mono text-xs font-semibold text-[var(--fg-accent)]">
                {String(index + 1).padStart(2, "0")}.
              </span>
              {section.title}
            </h2>
            <div className="mt-3 space-y-4 text-sm leading-[1.72] text-[var(--fg-soft)] sm:text-base">
              {section.content}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}

export function LegalParagraph({ children }: { children: ReactNode }) {
  return <p>{children}</p>;
}

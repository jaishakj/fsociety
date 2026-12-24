import type { ReactNode } from "react";

export interface LegalSection {
  title: string;
  content: ReactNode;
}

export function LegalLayout({ title, updated, sections }: { title: string; updated: string; sections: LegalSection[] }) {
  return (
    <article className="mx-auto max-w-[68ch] py-12 pb-24 sm:py-16">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--color-steel)]">
        FSOCIETY / Information
      </p>
      <h1 className="mt-4 font-display text-4xl leading-tight text-[var(--color-paper)] sm:text-[40px]">
        {title}
      </h1>
      <p className="mt-3 text-sm text-[var(--color-steel)]">Last updated: {updated}</p>
      <div className="mt-10 space-y-10 border-t border-white/10 pt-8">
        {sections.map((section, index) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold tracking-[-0.015em] text-[var(--color-paper)]">
              <span className="mr-2 font-mono text-sm font-medium text-[var(--color-steel)]">
                {String(index + 1).padStart(2, "0")}.
              </span>
              {section.title}
            </h2>
            <div className="mt-3 space-y-4 text-base leading-[1.7] text-[var(--color-paper)]/90">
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

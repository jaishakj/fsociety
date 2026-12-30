import { Instagram, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { storeMeta } from "@/config/storeMeta";
import { usePageMeta } from "@/hooks/usePageMeta";

export default function ContactPage() {
  usePageMeta(
    "Contact Us | FSOCIETY",
    "Reach FSOCIETY customer care by email, phone, WhatsApp, or Instagram from Chennai, India.",
    "/contact",
  );

  return (
    <div className="relative mx-auto max-w-4xl py-12 pb-20 sm:py-16">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
        FSOCIETY / CUSTOMER CARE
      </p>
      <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-[-0.025em] text-[var(--fg)] sm:text-5xl">
        Talk to a human
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--fg-soft)]">
        Questions about sizing, dispatch from Chennai, exchanges, or an existing order? Reach us directly using any channel below.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <a
          href={`mailto:${storeMeta.contactEmail}`}
          data-cursor
          className="group rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-6 transition-colors hover:border-[var(--fg-line-strong)]"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[var(--color-signal-dim)] text-[var(--fg-accent)]">
            <Mail size={18} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[var(--fg)]">Email</h2>
          <p className="mt-1 font-mono text-sm text-[var(--fg-soft)] group-hover:text-[var(--fg)]">
            {storeMeta.contactEmail}
          </p>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            Order support, cancellations, returns &amp; privacy requests
          </p>
        </a>

        <a
          href={storeMeta.whatsappUrl}
          target="_blank"
          rel="noreferrer"
          data-cursor
          className="group rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-6 transition-colors hover:border-[var(--fg-line-strong)]"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[var(--color-signal-dim)] text-[var(--fg-accent)]">
            <MessageCircle size={18} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[var(--fg)]">WhatsApp</h2>
          <p className="mt-1 font-mono text-sm text-[var(--fg-soft)] group-hover:text-[var(--fg)]">
            {storeMeta.phoneDisplay}
          </p>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            Quick fit checks, order status &amp; exchange help
          </p>
        </a>

        <a
          href={storeMeta.phoneHref}
          data-cursor
          className="group rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-6 transition-colors hover:border-[var(--fg-line-strong)]"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[var(--color-signal-dim)] text-[var(--fg-accent)]">
            <Phone size={18} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[var(--fg)]">Phone</h2>
          <p className="mt-1 font-mono text-sm text-[var(--fg-soft)] group-hover:text-[var(--fg)]">
            {storeMeta.phoneDisplay}
          </p>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            Direct call support for urgent delivery queries
          </p>
        </a>

        <a
          href={storeMeta.instagramUrl}
          target="_blank"
          rel="noreferrer"
          data-cursor
          className="group rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-6 transition-colors hover:border-[var(--fg-line-strong)]"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[var(--color-signal-dim)] text-[var(--fg-accent)]">
            <Instagram size={18} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[var(--fg)]">Instagram</h2>
          <p className="mt-1 font-mono text-sm text-[var(--fg-soft)] group-hover:text-[var(--fg)]">
            {storeMeta.instagramHandle}
          </p>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            New drops, styling &amp; direct messages
          </p>
        </a>
      </div>

      <section className="mt-8 grid gap-6 rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-6 sm:grid-cols-2">
        <div>
          <p className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--fg-accent)]">
            <MapPin size={13} aria-hidden="true" />
            Dispatch &amp; Location
          </p>
          <p className="mt-2 text-sm font-semibold text-[var(--fg)]">
            {storeMeta.legalEntityName || storeMeta.legalName}
          </p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            {storeMeta.businessStreetAddress || storeMeta.businessAddress}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--fg-muted)]">
            GSTIN: {storeMeta.gstin || "Provided on invoice / available on request"}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--fg-muted)]">
            13.08°N 80.27°E — Chennai, IN
          </p>
        </div>
        <div>
          <p className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--fg-accent)]">
            <ShieldCheck size={13} aria-hidden="true" />
            Grievance Officer
          </p>
          <p className="mt-2 text-sm font-semibold text-[var(--fg)]">{storeMeta.grievanceOfficer}</p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Email:{" "}
            <a href={`mailto:${storeMeta.grievanceEmail}`} className="text-[var(--fg)] underline underline-offset-4">
              {storeMeta.grievanceEmail}
            </a>
          </p>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            See{" "}
            <Link to="/shipping" className="text-[var(--fg)] underline underline-offset-4">
              Shipping &amp; Returns
            </Link>{" "}
            for dispatch timelines and consumer redressal details.
          </p>
        </div>
      </section>
    </div>
  );
}

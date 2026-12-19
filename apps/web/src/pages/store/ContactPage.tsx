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
    <div className="relative mx-auto max-w-4xl py-12 pb-24 sm:py-16">
      <div
        className="pointer-events-none absolute -top-16 right-1/4 h-[360px] w-[360px] rounded-full blur-3xl"
        style={{ background: "var(--color-signal-dim)", opacity: 0.3 }}
      />

      <div className="relative z-10">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--color-signal)]">
          FSOCIETY / CUSTOMER CARE
        </p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-[var(--color-paper)] sm:text-5xl">
          Talk to a human
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--color-steel)]">
          Questions about sizing, dispatch from Chennai, exchanges, or an existing order? Reach us directly using any channel below.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <a
            href={`mailto:${storeMeta.contactEmail}`}
            data-cursor
            className="group rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 transition-colors hover:border-[var(--color-signal)]/50"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-[var(--color-signal)]">
              <Mail size={18} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg text-[var(--color-paper)]">Email</h2>
            <p className="mt-1 font-mono text-sm text-[var(--color-steel)] group-hover:text-[var(--color-paper)]">
              {storeMeta.contactEmail}
            </p>
            <p className="mt-2 text-xs text-[var(--color-steel)]">
              Order support, cancellations, returns &amp; privacy requests
            </p>
          </a>

          <a
            href={storeMeta.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            data-cursor
            className="group rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 transition-colors hover:border-[var(--color-signal)]/50"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-[var(--color-signal)]">
              <MessageCircle size={18} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg text-[var(--color-paper)]">WhatsApp</h2>
            <p className="mt-1 font-mono text-sm text-[var(--color-steel)] group-hover:text-[var(--color-paper)]">
              {storeMeta.phoneDisplay}
            </p>
            <p className="mt-2 text-xs text-[var(--color-steel)]">
              Quick fit checks, order status &amp; exchange help
            </p>
          </a>

          <a
            href={storeMeta.phoneHref}
            data-cursor
            className="group rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 transition-colors hover:border-[var(--color-signal)]/50"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-[var(--color-signal)]">
              <Phone size={18} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg text-[var(--color-paper)]">Phone</h2>
            <p className="mt-1 font-mono text-sm text-[var(--color-steel)] group-hover:text-[var(--color-paper)]">
              {storeMeta.phoneDisplay}
            </p>
            <p className="mt-2 text-xs text-[var(--color-steel)]">
              Direct call support for urgent delivery queries
            </p>
          </a>

          <a
            href={storeMeta.instagramUrl}
            target="_blank"
            rel="noreferrer"
            data-cursor
            className="group rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 transition-colors hover:border-[var(--color-signal)]/50"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-[var(--color-signal)]">
              <Instagram size={18} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg text-[var(--color-paper)]">Instagram</h2>
            <p className="mt-1 font-mono text-sm text-[var(--color-steel)] group-hover:text-[var(--color-paper)]">
              {storeMeta.instagramHandle}
            </p>
            <p className="mt-2 text-xs text-[var(--color-steel)]">
              New drops, styling &amp; direct messages
            </p>
          </a>
        </div>

        <section className="mt-8 grid gap-6 rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 sm:grid-cols-2">
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-signal)]">
              <MapPin size={13} aria-hidden="true" />
              Dispatch &amp; Location
            </p>
            <p className="mt-2 text-sm text-[var(--color-paper)]">
              {storeMeta.legalEntityName || storeMeta.legalName}
            </p>
            <p className="mt-1 text-xs text-[var(--color-steel)]">
              {storeMeta.businessStreetAddress || storeMeta.businessAddress}
            </p>
            <p className="mt-1 font-mono text-xs text-[var(--color-steel)]">
              GSTIN: {storeMeta.gstin || "Provided on invoice / available on request"}
            </p>
            <p className="mt-1 font-mono text-xs text-[var(--color-steel)]">
              13.08°N 80.27°E — Chennai, IN
            </p>
          </div>
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-signal)]">
              <ShieldCheck size={13} aria-hidden="true" />
              Grievance Officer
            </p>
            <p className="mt-2 text-sm text-[var(--color-paper)]">{storeMeta.grievanceOfficer}</p>
            <p className="mt-1 text-xs text-[var(--color-steel)]">
              Email:{" "}
              <a href={`mailto:${storeMeta.grievanceEmail}`} className="underline underline-offset-4 hover:text-[var(--color-paper)]">
                {storeMeta.grievanceEmail}
              </a>
            </p>
            <p className="mt-2 text-xs text-[var(--color-steel)]">
              See{" "}
              <Link to="/shipping" className="text-[var(--color-paper)] underline underline-offset-4">
                Shipping &amp; Returns
              </Link>{" "}
              for dispatch timelines and consumer redressal details.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

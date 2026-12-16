import { ArrowUpRight, MapPin, Ruler, ShieldCheck, Truck } from "lucide-react";
import { Link } from "react-router-dom";

import { AppDownloadSection } from "@/components/home/AppDownloadSection";
import { Button } from "@/components/ui/Button";
import { storeMeta } from "@/config/storeMeta";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  COD_VERIFICATION_FEE_INR,
  FREE_SHIPPING_THRESHOLD_INR,
  STANDARD_SHIPPING_FEE_INR,
} from "@/lib/pincodeServiceability";

export default function AboutPage() {
  usePageMeta(
    "About FSOCIETY | Dresses built to stand out",
    "Learn about FSOCIETY, our Chennai women's fashion storefront, transparent pricing, and sizing approach.",
    "/about",
  );

  return (
    <div className="relative mx-auto max-w-4xl py-12 pb-24 sm:py-16">
      <div
        className="pointer-events-none absolute -top-20 left-1/4 h-[380px] w-[380px] rounded-full blur-3xl"
        style={{ background: "var(--color-signal-dim)", opacity: 0.3 }}
      />

      <div className="relative z-10">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--color-signal)]">
          FSOCIETY / OUR STORY
        </p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-[var(--color-paper)] sm:text-5xl">
          Dresses built for the person who refuses to blend in.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--color-steel)]">
          Based in Chennai, India, FSOCIETY curates bold silhouettes across dresses, handloom and contemporary sarees, camisoles, skirts, and oversized tees—paired with honest pricing and zero checkout surprises.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
            <MapPin size={18} className="text-[var(--color-signal)]" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg text-[var(--color-paper)]">Chennai dispatch</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--color-steel)]">
              Every order ships directly from {storeMeta.businessAddress} with pincode-level delivery estimates shown before you pay.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
            <Ruler size={18} className="text-[var(--color-signal)]" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg text-[var(--color-paper)]">Anatomical sizing</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--color-steel)]">
              Our Body Anatomy Size Chart maps exact garment measurements so you can pick your fit accurately the first time.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
            <ShieldCheck size={18} className="text-[var(--color-signal)]" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg text-[var(--color-paper)]">Upfront totals</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--color-steel)]">
              Free shipping at ₹{FREE_SHIPPING_THRESHOLD_INR.toLocaleString("en-IN")}+, ₹{STANDARD_SHIPPING_FEE_INR} standard shipping below, and optional COD (+₹{COD_VERIFICATION_FEE_INR})—always visible upfront.
            </p>
          </div>
        </div>

        <section className="mt-10 rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-signal)]">
                <Truck size={13} aria-hidden="true" />
                Explore more
              </p>
              <h2 className="mt-2 font-display text-2xl text-[var(--color-paper)]">
                Ready to find your edit?
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/shop" data-cursor>
                <Button variant="primary">Shop the collection</Button>
              </Link>
              <Link
                to="/reality"
                data-cursor
                className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-white/15 px-5 text-xs text-[var(--color-steel)] hover:bg-white/5 hover:text-[var(--color-paper)]"
              >
                Explore Reality <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                data-cursor
                className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-white/15 px-5 text-xs text-[var(--color-paper)] hover:bg-white/5"
              >
                Contact us <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <div id="android-app">
          <AppDownloadSection />
        </div>
      </div>
    </div>
  );
}

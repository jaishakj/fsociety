import { Instagram, Mail, Phone } from "lucide-react";
import { Link } from "react-router-dom";

import { SantaCap } from "@/components/christmas/ChristmasAssets";
import { Mascot } from "@/components/mascot/Mascot";
import { PaymentBadges } from "@/components/shared/PaymentBadges";
import { isChristmasActive } from "@/config/christmasTheme";
import { storeMeta } from "@/config/storeMeta";

export function Footer() {
  const christmas = isChristmasActive();
  return (
    <footer className="mx-auto mt-24 max-w-6xl border-t border-white/10 px-6 py-12 text-sm text-[var(--color-steel)]">
      <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-3">
            <Mascot
              directions="/mascot-directions.webp"
              reactions="/mascot-reactions.webp"
              size={52}
              label="FSOCIETY footer mascot"
            />
            <div>
              <span className="group relative inline-block font-display text-lg text-[var(--color-paper)]">
                {christmas ? (
                  <SantaCap
                    size={16}
                    animated
                    className="absolute -left-1.5 -top-2.5 -rotate-12"
                  />
                ) : null}
                FSOCIETY
              </span>
              <p className="mt-1 text-xs">Dresses built for the person who refuses to blend in.</p>
            </div>
          </div>
          <a
            href={storeMeta.instagramUrl}
            target="_blank"
            rel="noreferrer"
            data-cursor
            aria-label={`Instagram ${storeMeta.instagramHandle}`}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs hover:border-white/25 hover:text-[var(--color-paper)]"
          >
            <Instagram size={14} aria-hidden="true" />
            <span>{storeMeta.instagramHandle}</span>
          </a>
        </div>

        <div>
          <span className="text-xs font-medium text-[var(--color-paper)] sm:text-sm">Shop</span>
          <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <li>
              <Link to="/shop" data-cursor className="hover:text-[var(--color-paper)]">
                All products
              </Link>
            </li>
            <li>
              <Link to="/wishlist" data-cursor className="hover:text-[var(--color-paper)]">
                Wishlist
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <span className="text-xs font-medium text-[var(--color-paper)] sm:text-sm">Explore</span>
          <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <li>
              <Link to="/" data-cursor className="hover:text-[var(--color-paper)]">
                Home
              </Link>
            </li>
            <li>
              <Link to="/about" data-cursor className="hover:text-[var(--color-paper)]">
                About us
              </Link>
            </li>
            <li>
              <Link to="/contact" data-cursor className="hover:text-[var(--color-paper)]">
                Contact us
              </Link>
            </li>
            <li>
              <Link to="/reality" data-cursor className="hover:text-[var(--color-paper)]">
                Reality
              </Link>
            </li>
            <li>
              <Link to="/about#android-app" data-cursor className="hover:text-[var(--color-paper)]">
                Android App (Direct APK)
              </Link>
            </li>
            <li>
              <Link to="/settings" data-cursor className="hover:text-[var(--color-paper)]">
                Preferences &amp; style
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <span className="text-xs font-medium text-[var(--color-paper)] sm:text-sm">Contact</span>
          <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <li>
              <a
                href={`mailto:${storeMeta.contactEmail}`}
                className="inline-flex items-center gap-1.5 break-all hover:text-[var(--color-paper)]"
              >
                <Mail size={12} className="shrink-0" aria-hidden="true" />
                <span>{storeMeta.contactEmail}</span>
              </a>
            </li>
            <li>
              <a
                href={storeMeta.phoneHref}
                className="inline-flex items-center gap-1.5 hover:text-[var(--color-paper)]"
              >
                <Phone size={12} className="shrink-0" aria-hidden="true" />
                <span>{storeMeta.phoneDisplay}</span>
              </a>
            </li>
            <li>
              <a
                href={storeMeta.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--color-paper)]"
              >
                WhatsApp support ↗
              </a>
            </li>
            <li className="pt-1 text-xs">13.08&deg;N 80.27&deg;E &mdash; Chennai, IN</li>
          </ul>
        </div>

        <div>
          <span className="text-xs font-medium text-[var(--color-paper)] sm:text-sm">Legal &amp; Care</span>
          <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <li>
              <Link to="/shipping" data-cursor className="hover:text-[var(--color-paper)]">
                Shipping &amp; Returns
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" data-cursor className="hover:text-[var(--color-paper)]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms-of-service" data-cursor className="hover:text-[var(--color-paper)]">
                Terms of Service
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
        <span>&copy; {new Date().getFullYear()} FSOCIETY. All rights reserved.</span>
        <PaymentBadges compact />
      </div>
    </footer>
  );
}

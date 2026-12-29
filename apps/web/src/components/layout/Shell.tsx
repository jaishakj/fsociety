import { Outlet } from "react-router-dom";

import { PageTransition } from "@/animations/transitions/PageTransition";
import { ScrollRestoration } from "@/animations/transitions/ScrollRestoration";
import { BagToast } from "@/components/cart/BagToast";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { ParticleBurstProvider } from "@/components/feedback/ParticleBurst";
import { ConsentBanner } from "@/components/legal/ConsentBanner";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Footer } from "@/components/layout/Footer";
import { IntroShowreel } from "@/components/layout/IntroShowreel";
import { SizeChoiceDialog } from "@/components/cart/SizeChoiceDialog";
import { NavBar } from "@/components/layout/NavBar";
import { SearchModal } from "@/components/search/SearchModal";

export function Shell() {
  return (
    <ParticleBurstProvider>
      <div className="relative isolate min-h-[100svh] bg-[var(--bg)] text-[var(--text)]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <IntroShowreel />
        <CartDrawer />
        <BagToast />
        <SizeChoiceDialog />
        <SearchModal />
        <AnnouncementBar />
        <NavBar />
        <ScrollRestoration />
        <main id="main-content" tabIndex={-1} className="relative z-[1] mx-auto max-w-6xl px-4 outline-none sm:px-6">
          <PageTransition>
            <Outlet />
          </PageTransition>
          <div id="page-overlay-root" />
        </main>
        <div className="relative z-[1]">
          <Footer />
        </div>
        <ConsentBanner />
      </div>
    </ParticleBurstProvider>
  );
}

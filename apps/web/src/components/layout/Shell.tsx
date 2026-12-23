import { Outlet } from "react-router-dom";

import { PageTransition } from "@/animations/transitions/PageTransition";
import { ScrollRestoration } from "@/animations/transitions/ScrollRestoration";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { ParticleBurstProvider } from "@/components/feedback/ParticleBurst";
import { CustomCursor } from "@/components/cursor/CustomCursor";
import { ConsentBanner } from "@/components/legal/ConsentBanner";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Footer } from "@/components/layout/Footer";
import { IntroShowreel } from "@/components/layout/IntroShowreel";
import { SizeChoiceDialog } from "@/components/cart/SizeChoiceDialog";
import { NavBar } from "@/components/layout/NavBar";
import { SearchModal } from "@/components/search/SearchModal";
import { FallingLeavesField } from "@/components/ui/FallingLeavesField";
import { FireflyField } from "@/components/ui/FireflyField";

export function Shell() {
  return (
    <ParticleBurstProvider>
      <div className="relative isolate min-h-screen bg-transparent px-4 pb-4 pt-3">
        <div aria-hidden="true" className="solar-atmosphere" />
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <IntroShowreel />
        <FallingLeavesField />
        <FireflyField />
        <CustomCursor />
        <CartDrawer />
        <SizeChoiceDialog />
        <SearchModal />
        <AnnouncementBar />
        <NavBar />
        <ScrollRestoration />
        <main id="main-content" tabIndex={-1} className="relative z-[1] mx-auto max-w-6xl outline-none">
          <PageTransition>
            <Outlet />
          </PageTransition>
          {/* Portal target for page-level fixed overlays that must escape the
              page transition's transform without escaping the app stack. */}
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

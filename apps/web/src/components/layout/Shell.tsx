import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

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

function isEditorialRoute(pathname: string): boolean {
  return pathname === "/" || pathname.startsWith("/reality");
}

export function Shell() {
  const { pathname } = useLocation();
  const editorial = isEditorialRoute(pathname);

  useEffect(() => {
    document.body.classList.toggle("cursor-default", !editorial);
    return () => {
      document.body.classList.remove("cursor-default");
    };
  }, [editorial]);

  return (
    <ParticleBurstProvider>
      <div className="relative isolate min-h-[100svh] bg-[var(--bg)] text-[var(--text)]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <IntroShowreel />
        {editorial ? <CustomCursor /> : null}
        <CartDrawer />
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

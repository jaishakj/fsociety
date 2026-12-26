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
import { SnowfallCanvas } from "@/components/christmas/SnowfallCanvas";
import { FallingLeavesField } from "@/components/ui/FallingLeavesField";
import { FireflyField } from "@/components/ui/FireflyField";
import { isChristmasActive } from "@/config/christmasTheme";

function isAtmosphericRoute(pathname: string): boolean {
  return pathname === "/" || pathname.startsWith("/reality");
}

function isSnowRoute(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/shop" ||
    pathname.startsWith("/product/") ||
    pathname.startsWith("/reality")
  );
}

export function Shell() {
  const { pathname } = useLocation();
  const atmospheric = isAtmosphericRoute(pathname);
  const christmas = isChristmasActive();
  const showSnow = christmas && isSnowRoute(pathname);

  useEffect(() => {
    document.body.classList.toggle("cursor-default", !atmospheric);
    return () => {
      document.body.classList.remove("cursor-default");
    };
  }, [atmospheric]);

  useEffect(() => {
    if (christmas) {
      document.documentElement.dataset.christmas = "true";
    } else {
      delete document.documentElement.dataset.christmas;
    }
    return () => {
      delete document.documentElement.dataset.christmas;
    };
  }, [christmas]);

  return (
    <ParticleBurstProvider>
      <div
        className={`relative isolate min-h-[100svh] px-4 pb-4 pt-3 ${
          atmospheric ? "bg-transparent" : "surface-calm"
        }`}
      >
        {atmospheric ? <div aria-hidden="true" className="solar-atmosphere" /> : null}
        {showSnow ? <SnowfallCanvas /> : null}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <IntroShowreel />
        {atmospheric ? (
          <>
            <FallingLeavesField />
            <FireflyField />
            <CustomCursor />
          </>
        ) : null}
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

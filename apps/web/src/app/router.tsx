import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";

import { legalRoutes } from "@/app/legalRoutes";
import { Shell } from "@/components/layout/Shell";
import { Mascot } from "@/components/mascot/Mascot";
import HomePage from "@/pages/store/HomePage";
import ProductPage from "@/pages/store/ProductPage";
import ShopPage from "@/pages/store/ShopPage";

const CheckoutPage = lazy(() => import("@/pages/store/CheckoutPage"));
const OrderConfirmationPage = lazy(() => import("@/pages/store/OrderConfirmationPage"));
const WishlistPage = lazy(() => import("@/pages/store/WishlistPage"));
const ContactPage = lazy(() => import("@/pages/store/ContactPage"));
const AboutPage = lazy(() => import("@/pages/store/AboutPage"));
const SignUpPage = lazy(() => import("@/pages/account/SignUpPage"));
const SignInPage = lazy(() => import("@/pages/account/SignInPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/account/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/account/ResetPasswordPage"));
const AccountPage = lazy(() => import("@/pages/account/AccountPage"));
const ShippingProfilePage = lazy(() => import("@/pages/account/ShippingProfilePage"));
const SettingsPage = lazy(() => import("@/pages/account/SettingsPage"));
const PrivacyPolicyPage = lazy(() => import("@/pages/legal/PrivacyPolicyPage"));
const TermsOfServicePage = lazy(() => import("@/pages/legal/TermsOfServicePage"));
const ShippingReturnsPage = lazy(() => import("@/pages/legal/ShippingReturnsPage"));
const RealityHomePage = lazy(() => import("@/features/reality/pages/RealityHomePage"));
const TopicsPage = lazy(() => import("@/features/reality/pages/TopicsPage"));
const TopicDetailPage = lazy(() => import("@/features/reality/pages/TopicDetailPage"));
const ConceptsPage = lazy(() => import("@/features/reality/pages/ConceptsPage"));
const ConceptDetailPage = lazy(() => import("@/features/reality/pages/ConceptDetailPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

function withSuspense(node: JSX.Element) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center gap-3 py-24 text-center font-mono text-xs uppercase tracking-[0.18em] text-[var(--color-steel)]">
          <Mascot
            directions="/mascot-directions.webp"
            reactions="/mascot-reactions.webp"
            size={64}
            label="FSOCIETY loading mascot"
          />
          <span>Loading…</span>
        </div>
      }
    >
      {node}
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/shop", element: <ShopPage /> },
      { path: "/product/:slug", element: <ProductPage /> },
      { path: "/checkout", element: withSuspense(<CheckoutPage />) },
      { path: "/order-confirmation/:orderNumber", element: withSuspense(<OrderConfirmationPage />) },
      { path: "/sign-up/*", element: withSuspense(<SignUpPage />) },
      { path: "/sign-in/*", element: withSuspense(<SignInPage />) },
      { path: "/forgot-password", element: withSuspense(<ForgotPasswordPage />) },
      { path: "/reset-password", element: withSuspense(<ResetPasswordPage />) },
      { path: "/account", element: withSuspense(<AccountPage />) },
      { path: "/account/setup", element: withSuspense(<ShippingProfilePage />) },
      { path: "/settings", element: withSuspense(<SettingsPage />) },
      { path: "/wishlist", element: withSuspense(<WishlistPage />) },
      { path: "/contact", element: withSuspense(<ContactPage />) },
      { path: "/about", element: withSuspense(<AboutPage />) },
      { path: "/privacy", element: <Navigate to={legalRoutes.privacy} replace /> },
      { path: "/terms", element: <Navigate to={legalRoutes.terms} replace /> },
      { path: legalRoutes.privacy, element: withSuspense(<PrivacyPolicyPage />) },
      { path: legalRoutes.terms, element: withSuspense(<TermsOfServicePage />) },
      { path: "/shipping", element: withSuspense(<ShippingReturnsPage />) },
      { path: "/returns", element: withSuspense(<ShippingReturnsPage />) },
      { path: "/reality", element: withSuspense(<RealityHomePage />) },
      { path: "/reality/topics", element: withSuspense(<TopicsPage />) },
      { path: "/reality/topics/:slug", element: withSuspense(<TopicDetailPage />) },
      { path: "/reality/concepts", element: withSuspense(<ConceptsPage />) },
      { path: "/reality/concepts/:slug", element: withSuspense(<ConceptDetailPage />) },
      { path: "*", element: withSuspense(<NotFoundPage />) },
    ],
  },
]);

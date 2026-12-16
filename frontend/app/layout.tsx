import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { BRAND_NAME, BRAND_TAGLINE, THEME, themeCssVars } from "./constants";
import AnnouncementBar, { AnnouncementBarStatic } from "@/components/AnnouncementBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";
import SmoothScroll from "@/components/SmoothScroll";
import PageProgress from "@/components/PageProgress";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import ScrollKeeper from "@/components/ScrollKeeper";
import Providers from "@/store/Providers";
import CartDrawer from "@/components/shop/CartDrawer";
import AuthModal from "@/components/account/AuthModal";
import ChatWidget from "@/components/chat/ChatWidget";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  display: "swap",
});

// Providers (a Client Component) wraps every page, so Next's dev-only instant-navigation check cannot render it.
export const instant = false;

export const metadata: Metadata = {
  title: { default: `${BRAND_NAME} ${BRAND_TAGLINE}`, template: `%s · ${BRAND_NAME}` },
  description:
    "Traditional Ayurvedic herbs, churnas and oils, prepared with care. Shop Gopal Ayurvedic Center.",
};

export const viewport: Viewport = {
  themeColor: THEME.cream,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jost.variable} antialiased`}
      style={themeCssVars() as React.CSSProperties}
    >
      <body className="flex min-h-screen flex-col">
        {/* Redux uses Math.random() internally, so the store lives behind a Suspense boundary (Cache Components rule). */}
        <Suspense fallback={<AnnouncementBarStatic />}>
        <Providers>
          <SmoothScroll />
          <PageProgress />
          <AnalyticsTracker />
          <ScrollKeeper />
          <Suspense fallback={<AnnouncementBarStatic />}><AnnouncementBar /></Suspense>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <Suspense fallback={null}>
            <BottomNav />
          </Suspense>
          <CartDrawer />
          <AuthModal />
          <ChatWidget />
        </Providers>
        </Suspense>
      </body>
    </html>
  );
}

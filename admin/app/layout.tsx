import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { BRAND_NAME, themeCssVars } from "./constants";
import AuthProvider from "@/components/AuthProvider";

const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });
const jost = Jost({ variable: "--font-jost", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = { title: `${BRAND_NAME} Admin`, robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable} antialiased`} style={themeCssVars() as React.CSSProperties}>
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}

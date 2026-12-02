import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Inter, Space_Grotesk } from "next/font/google";
import { Logo, Wordmark } from "@/components/Logo";
import { MobileMenu } from "@/components/MobileMenu";
import { Sidebar, SidebarNav } from "@/components/Sidebar";
import { allowIndexing, siteUrl } from "@/lib/site";
import "./globals.css";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "Cloud Casebook";
const siteDescription =
  "Real-world cloud architecture, case by case: concepts, realistic implementations and interview practice for Salesforce architects and developers.";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-space-grotesk", display: "swap" });

// Every page reads the database at request time (no build-time database needed).
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the header and footer respect notches and home indicators
  themeColor: "#0b1f3a",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteName, template: `%s · ${siteName}` },
  description: siteDescription,
  applicationName: siteName,
  openGraph: { siteName, title: siteName, description: siteDescription, type: "website" },
  twitter: { card: "summary_large_image", title: siteName, description: siteDescription },
  robots: allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning covers only the element's own attributes, which browser extensions
    // (Grammarly, password managers and others) often add to <html> and <body> before React loads.
    // Mismatches inside the page are still reported.
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <body className="bg-slate-50 text-slate-800" suppressHydrationWarning>
        <div className="min-h-full flex">
          <Sidebar />
          <div className="flex-1 min-w-0 flex flex-col">
            <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 pt-[env(safe-area-inset-top)]">
              <div className="h-14 px-3 md:px-8 flex items-center gap-2 md:gap-3">
                <MobileMenu>
                  <SidebarNav />
                </MobileMenu>
                <Link href="/" className="md:hidden flex min-w-0 items-center gap-2" aria-label={`${siteName} home`}>
                  <Logo className="w-7 h-7 shrink-0" />
                  <Wordmark className="text-base truncate" />
                </Link>
                <span className="flex-1" />
                <Link
                  href="/interview/practice"
                  className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg bg-brand-600 text-white hover:bg-brand-700"
                >
                  <span aria-hidden="true">▶</span> Practice
                </Link>
              </div>
            </header>
            <main className="flex-1 px-4 md:px-8 py-5 md:py-6 max-w-6xl w-full">{children}</main>
            <footer className="px-4 md:px-8 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-200 bg-white text-xs text-slate-500">
              <p>
                {siteName} · Implementations are <strong>realistic composites</strong>, not real customers. Items marked{" "}
                <span className="verify-chip">⚑ verify</span> still need checking against current Salesforce documentation.
              </p>
              <p className="mt-1">
                An independent study resource, not affiliated with or endorsed by Salesforce, Inc. Salesforce and related marks are
                trademarks of Salesforce, Inc.
              </p>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { fetchWebsiteSettings } from "@/lib/api-client";

const cormorant = localFont({
  src: "./fonts/cormorant-garamond.woff2",
  weight: "500 700",
  variable: "--font-serif",
  display: "swap",
});

const plusJakarta = localFont({
  src: "./fonts/plus-jakarta-sans.woff2",
  weight: "400 700",
  variable: "--font-sans",
  display: "swap",
});

async function safeGetSettings() {
  try {
    return await fetchWebsiteSettings();
  } catch {
    return null;
  }
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await safeGetSettings();
  const siteName = settings?.branding?.websiteName || "KulMitra";
  const defaultTitle =
    settings?.seoDefaults?.defaultTitle ||
    `${siteName} | Real Estate Brokerage & Property Discovery`;
  const defaultDesc =
    settings?.seoDefaults?.defaultDescription ||
    "Discover residential properties, plots, villas, flats, and independent houses for buying and renting with guidance from KulMitra.";
  const ogImageUrl = settings?.seoDefaults?.ogImageUrl || undefined;

  const fallbackOrigin = process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000";

  return {
    metadataBase: new URL(
      settings?.seoDefaults?.canonicalBaseUrl ||
        process.env.NEXT_PUBLIC_SITE_URL ||
        fallbackOrigin
    ),
    title: {
      default: defaultTitle,
      template: `%s | ${siteName}`,
    },
    description: defaultDesc,
    icons: {
      icon: settings?.branding?.faviconUrl || "/images/kulmitra-favicon.png",
      apple: settings?.branding?.faviconUrl || "/images/kulmitra-favicon.png",
    },
    openGraph: {
      title: defaultTitle,
      description: defaultDesc,
      type: "website",
      locale: "en_IN",
      siteName,
      images: ogImageUrl ? [{ url: ogImageUrl }] : undefined,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await safeGetSettings();
  const b = settings?.branding;

  const brandVars = {
    ...(b?.primaryColor ? { "--kulmitr-primary": b.primaryColor } : {}),
    ...(b?.secondaryColor ? { "--kulmitr-secondary": b.secondaryColor } : {}),
    ...(b?.accentColor ? { "--kulmitr-accent": b.accentColor } : {}),
  } as React.CSSProperties;

  return (
    <html
      lang="en"
      style={brandVars}
      className={`${cormorant.variable} ${plusJakarta.variable}`}
    >
      <body
        style={{
          backgroundColor: b?.secondaryColor || undefined,
          fontFamily:
            b?.bodyFont === "cormorant"
              ? "var(--font-serif), Georgia, serif"
              : b?.bodyFont === "sans"
                ? "system-ui, sans-serif"
                : undefined,
        }}
        className="flex min-h-[100dvh] flex-col bg-stone-50 text-stone-900 antialiased"
      >
        <Header initialSettings={settings} />
        <main className="flex-1">{children}</main>
        <Footer initialSettings={settings} />
      </body>
    </html>
  );
}

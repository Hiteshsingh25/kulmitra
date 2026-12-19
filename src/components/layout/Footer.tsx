"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MapPin, Phone } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { fetchWebsiteSettings } from "@/lib/api-client";
import { WebsiteSettingsDoc } from "@/types/marketplace";

const FALLBACK_QUICK_LINKS = [
  { id: "q-home", label: "Home", href: "/", order: 1, enabled: true },
  { id: "q-services", label: "Services", href: "/services", order: 2, enabled: true },
  { id: "q-about", label: "About Us", href: "/about", order: 3, enabled: true },
  { id: "q-contact", label: "Contact Us", href: "/contact", order: 4, enabled: true },
  { id: "q-dashboard", label: "My Properties", href: "/dashboard", order: 5, enabled: true },
];

const FALLBACK_EXPLORE_LINKS = [
  { id: "e-buy", label: "For Buy", href: "/buy", order: 1, enabled: true },
  { id: "e-rent", label: "For Rent", href: "/rent", order: 2, enabled: true },
  { id: "e-plot", label: "Plots & Land", href: "/buy?category=plot", order: 3, enabled: true },
  { id: "e-villa", label: "Villas", href: "/buy?category=villa", order: 4, enabled: true },
  { id: "e-flat", label: "Flats & Apartments", href: "/buy?category=flat", order: 5, enabled: true },
];

export function Footer({
  initialSettings = null,
}: {
  initialSettings?: WebsiteSettingsDoc | null;
}) {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();
  const [settings, setSettings] = useState<WebsiteSettingsDoc | null>(
    initialSettings
  );

  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    fetchWebsiteSettings()
      .then((s) => {
        if (active) setSettings(s);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  if (isAdminRoute) {
    return null;
  }

  const footerCfg = settings?.footer;
  const branding = settings?.branding;
  const contact = settings?.contact;

  const quickLinks = (
    footerCfg?.quickLinks?.length ? footerCfg.quickLinks : FALLBACK_QUICK_LINKS
  )
    .filter((l) => l.enabled)
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const exploreLinks = (
    footerCfg?.exploreLinks?.length ? footerCfg.exploreLinks : FALLBACK_EXPLORE_LINKS
  )
    .filter((l) => l.enabled)
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const socialEntries = contact?.socialLinks
    ? Object.entries(contact.socialLinks).filter(([, url]) => Boolean(url))
    : [];

  return (
    <footer
      style={{
        backgroundColor: footerCfg?.backgroundColor || undefined,
        color: footerCfg?.textColor || undefined,
      }}
      className="border-t border-stone-200 bg-stone-900 text-stone-300"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            {footerCfg?.showLogo !== false && (
              <Link
                href="/"
                aria-label={`${branding?.websiteName || "KulMitra"} Home`}
                className="inline-block"
              >
                <BrandMark
                  inverted
                  logoUrl={branding?.logoUrl || undefined}
                  websiteName={branding?.websiteName || "KulMitra"}
                  tagline={branding?.tagline || "Real Estate"}
                />
              </Link>
            )}
            <p className="mt-4 max-w-sm text-sm leading-relaxed opacity-80">
              {footerCfg?.description ||
                "KulMitra is a real-estate brokerage and property marketplace connecting buyers and renters with KulMitra-managed inventory and registered owner listings."}
            </p>
            {socialEntries.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3 text-xs">
                {socialEntries.map(([platform, url]) => (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="capitalize underline-offset-4 hover:underline"
                  >
                    {platform === "x" ? "X" : platform}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] opacity-95">
              Quick Links
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm opacity-85">
              {quickLinks.map((link) => (
                <li key={link.id || link.href}>
                  <Link href={link.href} className="transition-opacity hover:opacity-100">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <div className="lg:col-span-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] opacity-95">
              Explore Properties
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm opacity-85">
              {exploreLinks.map((link) => (
                <li key={link.id || link.href}>
                  <Link href={link.href} className="transition-opacity hover:opacity-100">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Live Configured Contact Details */}
          <div className="lg:col-span-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] opacity-95">
              Contact Details
            </h2>
            <ul className="mt-4 space-y-3 text-sm opacity-85">
              {contact?.primaryPhone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{contact.primaryPhone}</span>
                </li>
              )}
              {contact?.email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{contact.email}</span>
                </li>
              )}
              {contact?.officeAddress && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {contact.officeAddress}
                    {contact.city ? `, ${contact.city}` : ""}
                    {contact.state ? `, ${contact.state}` : ""}
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-stone-800/60 pt-8 text-xs opacity-70 sm:flex-row sm:items-center">
          <p>
            &copy; {currentYear}{" "}
            {footerCfg?.copyrightText || "KulMitra Real Estate. All rights reserved."}
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="transition-opacity hover:opacity-100">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-opacity hover:opacity-100">
              Terms of Use
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Plus,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import {
  fetchCategories,
  fetchCurrentUser,
  fetchWebsiteSettings,
  logoutUser,
} from "@/lib/api-client";
import {
  CategoryItem,
  UserProfile,
  WebsiteSettingsDoc,
} from "@/types/marketplace";

const FALLBACK_NAV = [
  { id: "home", label: "Home", href: "/", order: 1, enabled: true },
  { id: "buy", label: "For Buy", href: "/buy", order: 2, enabled: true },
  { id: "rent", label: "For Rent", href: "/rent", order: 3, enabled: true },
  { id: "services", label: "Services", href: "/services", order: 4, enabled: true },
  { id: "about", label: "About Us", href: "/about", order: 5, enabled: true },
  { id: "contact", label: "Contact", href: "/contact", order: 6, enabled: true },
];

export function Header({
  initialSettings = null,
}: {
  initialSettings?: WebsiteSettingsDoc | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<WebsiteSettingsDoc | null>(
    initialSettings
  );
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    fetchCurrentUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    fetchWebsiteSettings()
      .then((s) => {
        if (active) setSettings(s);
      })
      .catch(() => {});
    fetchCategories()
      .then((cats) => {
        if (active) setCategories(cats);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname, isAdminRoute]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setServicesOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setServicesOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setServicesOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  if (isAdminRoute) {
    return null;
  }

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } catch {
      // Clear local state regardless
    }
    setUser(null);
    if (pathname.startsWith("/dashboard")) {
      router.push("/");
    }
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navLinkClass = (active: boolean) =>
    `px-3 py-2 text-sm font-medium transition-colors rounded ${
      active
        ? "text-forest-700 bg-forest-50"
        : "hover:opacity-80"
    }`;

  const headerCfg = settings?.header;
  const branding = settings?.branding;
  const sticky = headerCfg ? headerCfg.sticky : true;
  const showLogo = headerCfg ? headerCfg.showLogo : true;
  const showCta = headerCfg ? headerCfg.showCta : true;
  const ctaLabel = headerCfg?.ctaLabel || "List Your Property";
  const ctaHref =
    headerCfg?.ctaHref && headerCfg.ctaHref !== "/dashboard/properties/new"
      ? headerCfg.ctaHref
      : user
        ? "/dashboard/properties/new"
        : "/login?redirect=/dashboard/properties/new";

  const navItems = (
    headerCfg?.navItems?.length ? headerCfg.navItems : FALLBACK_NAV
  )
    .filter((i) => i.enabled)
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const dropdownCategories = [
    {
      label: "All Services & Categories",
      href: "/services",
      description: "Explore how KulMitra supports buyers, renters, and owners.",
    },
    ...categories.map((cat) => ({
      label: cat.name,
      href: `/buy?category=${encodeURIComponent(cat.slug)}`,
      description: cat.description || `Browse ${cat.name} listings on KulMitra.`,
    })),
    {
      label: "Rental Homes",
      href: "/rent",
      description: "Properties available on monthly lease.",
    },
  ];

  return (
    <header
      style={{
        backgroundColor: headerCfg?.backgroundColor || undefined,
        color: headerCfg?.textColor || undefined,
      }}
      className={`${sticky ? "sticky top-0 z-40" : "relative z-40"} border-b border-stone-200 bg-stone-50/95 backdrop-blur-sm`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {showLogo ? (
          <Link
            href="/"
            aria-label={`${branding?.websiteName || "KulMitra"} Home`}
            className="shrink-0"
          >
            <BrandMark
              logoUrl={branding?.logoUrl || undefined}
              websiteName={branding?.websiteName || "KulMitra"}
              tagline={branding?.tagline || "Real Estate"}
              primaryColor={branding?.primaryColor}
              accentColor={branding?.accentColor}
            />
          </Link>
        ) : (
          <span />
        )}

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 xl:gap-1 lg:flex"
        >
          {navItems.map((item) => {
            if (item.href === "/services") {
              return (
                <div key={item.id || item.href} className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setServicesOpen((prev) => !prev)}
                    aria-expanded={servicesOpen}
                    aria-haspopup="true"
                    className={`inline-flex items-center gap-1 px-3 py-2 text-sm font-medium transition-colors rounded ${
                      isActive("/services") || servicesOpen
                        ? "text-forest-700 bg-forest-50"
                        : "hover:opacity-80"
                    }`}
                  >
                    {item.label}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-150 ${
                        servicesOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {servicesOpen && (
                    <div
                      role="menu"
                      aria-label="Property services and categories"
                      className="absolute left-0 mt-2 w-80 rounded-md border border-stone-200 bg-white p-2 text-stone-900 shadow-lg"
                    >
                      {dropdownCategories.map((sub) => (
                        <Link
                          key={sub.href + sub.label}
                          href={sub.href}
                          role="menuitem"
                          onClick={() => setServicesOpen(false)}
                          className="group flex items-start justify-between rounded px-3 py-2.5 transition-colors hover:bg-stone-50"
                        >
                          <div>
                            <p className="text-sm font-medium text-stone-900 group-hover:text-forest-700">
                              {sub.label}
                            </p>
                            <p className="mt-0.5 text-xs text-stone-500">
                              {sub.description}
                            </p>
                          </div>
                          <ArrowUpRight
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400 group-hover:text-forest-700"
                            aria-hidden="true"
                          />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <Link
                key={item.id || item.href}
                href={item.href}
                className={navLinkClass(isActive(item.href))}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {showCta && (
            <Link
              href={ctaHref}
              className="inline-flex items-center gap-1.5 rounded border border-terracotta-600/40 bg-terracotta-50 px-3 py-2 text-xs font-semibold text-terracotta-700 transition-colors hover:bg-terracotta-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ctaLabel}</span>
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/chat"
                className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100"
              >
                <MessageCircle className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
                <span>Chat</span>
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded border border-forest-700 bg-forest-700 px-3.5 py-2 text-xs font-medium text-stone-50 hover:bg-forest-800"
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>My Properties</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-2 py-2 text-xs font-medium text-stone-600 hover:text-stone-900"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-2.5 py-2 text-sm font-medium transition-colors hover:opacity-80"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded border border-forest-700 bg-forest-700 px-3.5 py-2 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="rounded border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100"
          >
            {user ? "My Properties" : "Login"}
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded border border-stone-200 bg-white text-stone-800 hover:bg-stone-100"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="fixed inset-x-0 top-[72px] z-50 h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-t border-stone-200 bg-stone-50 px-4 py-6 text-stone-900 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              if (item.href === "/services") {
                return (
                  <div key={item.id || item.href}>
                    <button
                      type="button"
                      onClick={() => setMobileServicesOpen((prev) => !prev)}
                      aria-expanded={mobileServicesOpen}
                      className="flex w-full items-center justify-between rounded px-3 py-3 text-base font-medium text-stone-900 hover:bg-stone-100"
                    >
                      <span>{item.label} &amp; Categories</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          mobileServicesOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {mobileServicesOpen && (
                      <div className="ml-3 flex flex-col gap-1 border-l border-stone-200 py-1 pl-3">
                        {dropdownCategories.map((sub) => (
                          <Link
                            key={sub.href + sub.label}
                            href={sub.href}
                            className="rounded px-3 py-2 text-sm text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <Link
                  key={item.id || item.href}
                  href={item.href}
                  className="rounded px-3 py-3 text-base font-medium text-stone-900 hover:bg-stone-100"
                >
                  {item.label}
                </Link>
              );
            })}
            {showCta && (
              <Link
                href={ctaHref}
                className="mt-2 inline-flex items-center gap-2 rounded bg-terracotta-50 px-3 py-3 text-base font-semibold text-terracotta-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{ctaLabel}</span>
              </Link>
            )}
          </nav>

          <div className="mt-6 border-t border-stone-200 pt-6">
            {user ? (
              <div className="space-y-3 rounded border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                  Signed In
                </p>
                <p className="text-sm font-medium text-stone-900">
                  {user.name || user.mobile}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/dashboard"
                    className="flex items-center justify-center rounded bg-forest-700 px-3 py-2 text-sm font-medium text-stone-50"
                  >
                    My Properties
                  </Link>
                  <Link
                    href="/dashboard/chat"
                    className="flex items-center justify-center rounded border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100"
                  >
                    Messages
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/dashboard/callbacks"
                    className="flex items-center justify-center rounded border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100"
                  >
                    Callbacks
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="rounded border border-stone-300 px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100"
                  >
                    Logout
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  className="flex items-center justify-center rounded border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 hover:bg-stone-100"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="flex items-center justify-center rounded bg-forest-700 px-4 py-2.5 text-sm font-medium text-stone-50 hover:bg-forest-800"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

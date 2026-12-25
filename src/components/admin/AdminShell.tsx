"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  Building2,
  ClipboardList,
  ExternalLink,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  MessageSquare,
  Navigation,
  Palette,
  Phone,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import {
  AdminIdentity,
  adminLogout,
  fetchCurrentAdmin,
} from "@/lib/api-client";

const OPERATIONS_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/properties", label: "Properties", icon: Building2 },
  { href: "/admin/enquiries", label: "Enquiries & Callbacks", icon: MessageSquare },
  { href: "/admin/chat", label: "Property Chats", icon: MessageCircle },
  { href: "/admin/locations", label: "Locations", icon: MapPin },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/audit-logs", label: "Activity / Audit Logs", icon: ClipboardList },
  { href: "/admin/settings", label: "Account Settings", icon: Settings },
];

const WEBSITE_MGMT_NAV = [
  { href: "/admin/website/pages?page=home", matchPath: "/admin/website/pages", label: "Homepage & Pages", icon: LayoutTemplate },
  { href: "/admin/website/branding", matchPath: "/admin/website/branding", label: "Branding Settings", icon: Palette },
  { href: "/admin/website/navigation", matchPath: "/admin/website/navigation", label: "Header & Footer", icon: Navigation },
  { href: "/admin/services", matchPath: "/admin/services", label: "Services Management", icon: Briefcase },
  { href: "/admin/categories", matchPath: "/admin/categories", label: "Property Categories", icon: FolderTree },
  { href: "/admin/website/contact", matchPath: "/admin/website/contact", label: "Contact Information", icon: Phone },
  { href: "/admin/property-form-config", matchPath: "/admin/property-form-config", label: "Listing Form Config", icon: Sliders },
  { href: "/admin/media", matchPath: "/admin/media", label: "Media Management", icon: ImageIcon },
  { href: "/admin/website/seo", matchPath: "/admin/website/seo", label: "SEO Settings", icon: Globe },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/admin/login";

  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [checking, setChecking] = useState(!isLoginPage);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      return;
    }
    let active = true;
    setChecking(true);
    fetchCurrentAdmin()
      .then((a) => {
        if (active) {
          setAdmin(a);
          setChecking(false);
        }
      })
      .catch(() => {
        if (active) {
          router.replace("/admin/login");
        }
      });
    return () => {
      active = false;
    };
  }, [isLoginPage, router, pathname]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (checking || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-600">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Verifying Super Admin session...</span>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await adminLogout();
    } catch {
      // ignore
    }
    router.replace("/admin/login");
  };

  const allNav = [
    ...OPERATIONS_NAV.map((i) => ({ ...i, matchPath: i.href })),
    ...WEBSITE_MGMT_NAV,
  ];
  const currentTitle =
    allNav.find((item) =>
      item.matchPath === "/admin"
        ? pathname === "/admin"
        : pathname === item.matchPath || pathname.startsWith(`${item.matchPath}/`)
    )?.label || "Super Admin";

  const renderNavLinks = () => (
    <nav aria-label="Super Admin navigation" className="space-y-5">
      <div>
        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
          Operations
        </p>
        <div className="mt-1.5 space-y-0.5">
          {OPERATIONS_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "bg-forest-700 text-stone-50"
                    : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div>
        <p className="flex items-center gap-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-terracotta-600">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>Website Management</span>
        </p>
        <div className="mt-1.5 space-y-0.5">
          {WEBSITE_MGMT_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.matchPath ||
              pathname.startsWith(`${item.matchPath}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "bg-forest-700 text-stone-50"
                    : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-stone-50">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-stone-200 bg-white lg:flex">
        <div className="border-b border-stone-200 px-5 py-4">
          <Link href="/admin" className="inline-block">
            <BrandMark />
          </Link>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
            <Shield className="h-3 w-3 text-forest-700" aria-hidden="true" />
            <span>Super Admin Console</span>
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavLinks()}
        </div>

        <div className="border-t border-stone-200 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-stone-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="rounded border border-stone-200 p-2 text-stone-700 hover:bg-stone-100 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="font-serif text-xl font-semibold text-stone-900 sm:text-2xl">
              {currentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 rounded border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 sm:inline-flex"
            >
              <span>Public Site</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <div className="flex items-center gap-2 rounded border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs">
              <Shield className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
              <span className="font-medium text-stone-800">{admin.username}</span>
            </div>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-4 py-4">
              <BrandMark />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close admin menu"
                className="rounded p-1.5 text-stone-600 hover:bg-stone-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              {renderNavLinks()}
            </div>
            <div className="border-t border-stone-200 p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

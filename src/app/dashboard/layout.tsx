"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  Loader2,
  LogOut,
  MessageCircle,
  PhoneCall,
  Plus,
  User as UserIcon,
} from "lucide-react";
import {
  fetchChatUnreadCount,
  fetchCurrentUser,
  logoutUser,
} from "@/lib/api-client";
import { UserProfile } from "@/types/marketplace";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checking, setChecking] = useState(true);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((u) => {
        if (active) {
          setUser(u);
          setChecking(false);
          fetchChatUnreadCount()
            .then((count) => {
              if (active) setUnreadChatCount(count);
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        if (active) {
          router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        }
      });
    return () => {
      active = false;
    };
  }, [pathname, router]);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      // ignore
    }
    router.push("/");
  };

  if (checking || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-stone-50 text-sm text-stone-600">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Loading your account...</span>
      </div>
    );
  }

  const navItems = [
    { href: "/dashboard", label: "My Properties", icon: Building2 },
    {
      href: "/dashboard/chat",
      label: "Messages",
      icon: MessageCircle,
      badge: unreadChatCount,
    },
    { href: "/dashboard/callbacks", label: "Callbacks", icon: PhoneCall },
    { href: "/dashboard/properties/new", label: "Add Property", icon: Plus },
    { href: "/dashboard/profile", label: "Profile", icon: UserIcon },
  ];

  return (
    <div className="min-h-[75vh] bg-stone-50">
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest-700">
              Account Workspace
            </p>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-stone-900 sm:text-3xl">
              {user.name ? `Welcome, ${user.name}` : user.mobile}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-forest-700 text-stone-50"
                      : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span
                      className={`inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                        active
                          ? "bg-white text-forest-800"
                          : "bg-terracotta-600 text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}

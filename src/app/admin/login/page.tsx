"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Shield } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { adminLogin, fetchCurrentAdmin } from "@/lib/api-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCurrentAdmin()
      .then(() => {
        if (active) router.replace("/admin");
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!username.trim() || !password) {
      setErrorMsg("Enter both username and password.");
      return;
    }

    setSubmitting(true);
    try {
      await adminLogin({ username: username.trim(), password });
      router.replace("/admin");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Invalid Super Admin credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 text-sm text-stone-600">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Checking session...</span>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 px-4 py-12">
      <div className="w-full max-w-md rounded-md border border-stone-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="flex items-center justify-between">
          <BrandMark />
          <span className="inline-flex items-center gap-1 rounded bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-700">
            <Shield className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            <span>Super Admin</span>
          </span>
        </div>

        <h1 className="mt-6 font-serif text-3xl font-semibold text-stone-900">
          Admin Console Sign In
        </h1>
        <p className="mt-1.5 text-sm text-stone-600">
          Restricted to the single authorized KulMitra Super Admin account.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-username"
              className="block text-xs font-medium text-stone-700"
            >
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-stone-700"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded bg-forest-700 px-5 py-3 text-sm font-medium text-stone-50 hover:bg-forest-800 disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{submitting ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

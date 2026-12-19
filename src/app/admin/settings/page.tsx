"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { adminChangePassword } from "@/lib/api-client";

export default function AdminSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword.length < 10) {
      setErrorMsg("New password must be at least 10 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      const res = await adminChangePassword({ currentPassword, newPassword });
      setSuccessMsg(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update password."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-md border border-stone-200 bg-white p-6 sm:p-8"
      >
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Super Admin Security
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            KulMitra enforces a single Super Admin account. Changing your password
            automatically revokes any other active admin sessions.
          </p>
        </div>

        <div>
          <label
            htmlFor="adm-curr-pw"
            className="block text-xs font-medium text-stone-700"
          >
            Current Password
          </label>
          <input
            id="adm-curr-pw"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1.5 w-full rounded border border-stone-300 px-3 py-2.5 text-sm text-stone-900"
          />
        </div>

        <div>
          <label
            htmlFor="adm-new-pw"
            className="block text-xs font-medium text-stone-700"
          >
            New Password (min 10 characters)
          </label>
          <input
            id="adm-new-pw"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1.5 w-full rounded border border-stone-300 px-3 py-2.5 text-sm text-stone-900"
          />
        </div>

        <div>
          <label
            htmlFor="adm-confirm-pw"
            className="block text-xs font-medium text-stone-700"
          >
            Confirm New Password
          </label>
          <input
            id="adm-confirm-pw"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1.5 w-full rounded border border-stone-300 px-3 py-2.5 text-sm text-stone-900"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded border border-forest-200 bg-forest-50 p-3 text-xs text-forest-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded bg-forest-700 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-forest-800 disabled:opacity-60"
          >
            {saving && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{saving ? "Updating..." : "Update Password"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

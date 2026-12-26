"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import {
  fetchCities,
  fetchCurrentUser,
  setAccountPassword,
  updateMyProfile,
} from "@/lib/api-client";
import { formatDateLabel } from "@/lib/formatters";
import { CityItem, UserProfile } from "@/types/marketplace";

export default function UserProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cityId, setCityId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCurrentUser(), fetchCities()])
      .then(([u, cts]) => {
        if (!active) return;
        setUser(u);
        setCities(cts);
        setName(u.name || "");
        setEmail(u.email || "");
        setCityId(u.cityId || "");
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load profile."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const res = await updateMyProfile({
        name: name.trim() || undefined,
        email: email.trim(),
        cityId: cityId || null,
      });
      setUser(res.data.user);
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);
    if (newPassword.length < 6) {
      setPwError("Password must be at least 6 characters.");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await setAccountPassword(newPassword);
      setPwSuccess(res.message);
      setNewPassword("");
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : "Unable to update password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-stone-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Loading profile...</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-md border border-stone-200 bg-white p-6 sm:p-8"
      >
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Profile Details
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Member since {formatDateLabel(user.createdAt)} &bull; Status:{" "}
            <span className="capitalize">{user.accountStatus}</span>
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="profile-mobile"
              className="block text-xs font-medium text-stone-700"
            >
              Verified Mobile Number
            </label>
            <input
              id="profile-mobile"
              type="text"
              disabled
              value={user.mobile}
              className="mt-1.5 w-full rounded border border-stone-200 bg-stone-100 px-3 py-2.5 text-sm text-stone-600 tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-medium text-stone-700"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="block text-xs font-medium text-stone-700"
            >
              Email Address (Optional)
            </label>
            <input
              id="profile-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="profile-city"
              className="block text-xs font-medium text-stone-700"
            >
              Your City (Optional)
            </label>
            <select
              id="profile-city"
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            >
              <option value="">Unspecified</option>
              {cities.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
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

        {successMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded border border-forest-200 bg-forest-50 p-3 text-xs text-forest-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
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
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>
      </form>

      <form
        onSubmit={handleSavePassword}
        className="space-y-4 rounded-md border border-stone-200 bg-white p-6 sm:p-8"
      >
        <div className="flex items-start gap-2.5">
          <KeyRound className="mt-1 h-5 w-5 text-forest-700" aria-hidden="true" />
          <div>
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              Account Password
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Set or update a password so you can sign in anytime with your
              mobile number and password.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-new-password"
            className="block text-xs font-medium text-stone-700"
          >
            New Password
          </label>
          <input
            id="profile-new-password"
            type="password"
            minLength={6}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
          />
        </div>

        {pwError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pwError}</span>
          </div>
        )}

        {pwSuccess && (
          <div
            role="status"
            className="flex items-start gap-2 rounded border border-forest-200 bg-forest-50 p-3 text-xs text-forest-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pwSuccess}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 rounded bg-stone-900 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-stone-800 disabled:opacity-60"
          >
            {savingPassword && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{savingPassword ? "Updating..." : "Save Password"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

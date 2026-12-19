"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, Plus, Search } from "lucide-react";
import {
  createAdminLocation,
  fetchAdminLocations,
  toggleAdminLocationStatus,
} from "@/lib/api-client";
import { CityItem, LocalityItem, StateItem } from "@/types/marketplace";

export default function AdminLocationsPage() {
  const [q, setQ] = useState("");
  const [states, setStates] = useState<StateItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [localities, setLocalities] = useState<LocalityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [kind, setKind] = useState<"state" | "city" | "locality">("locality");
  const [name, setName] = useState("");
  const [stateId, setStateId] = useState("");
  const [cityId, setCityId] = useState("");
  const [saving, setSaving] = useState(false);

  const loadLocations = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminLocations(q.trim());
      setStates(res.data.states);
      setCities(res.data.cities);
      setLocalities(res.data.localities);
      if (!stateId && res.data.states[0]) setStateId(res.data.states[0]._id);
      if (!cityId && res.data.cities[0]) setCityId(res.data.cities[0]._id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load locations."
      );
    } finally {
      setLoading(false);
    }
  }, [q, stateId, cityId]);

  useEffect(() => {
    loadLocations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      if (kind === "state") {
        await createAdminLocation({
          kind: "state",
          country: "India",
          name: name.trim(),
        });
      } else if (kind === "city") {
        await createAdminLocation({
          kind: "city",
          stateId,
          name: name.trim(),
        });
      } else {
        await createAdminLocation({
          kind: "locality",
          cityId,
          name: name.trim(),
        });
      }
      setName("");
      await loadLocations();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to create location."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (
    id: string,
    locKind: "state" | "city" | "locality",
    currentActive: boolean
  ) => {
    try {
      await toggleAdminLocationStatus(id, locKind, !currentActive);
      await loadLocations();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Status toggle failed.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Search & Add Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-md border border-stone-200 bg-white p-5 lg:col-span-5"
        >
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            Add Normalized Location
          </h2>
          <div className="grid grid-cols-3 gap-1 rounded bg-stone-100 p-1 text-xs font-medium">
            {(["state", "city", "locality"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded py-1.5 capitalize ${
                  kind === k
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600"
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          {kind === "city" && (
            <select
              aria-label="Parent state"
              value={stateId}
              onChange={(e) => setStateId(e.target.value)}
              className="w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
            >
              {states.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          {kind === "locality" && (
            <select
              aria-label="Parent city"
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="w-full rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
            >
              {cities.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex gap-2">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`Enter ${kind} name...`}
              className="flex-1 rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1 rounded bg-forest-700 px-4 py-2 text-xs font-semibold text-stone-50 hover:bg-forest-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </form>

        <div className="flex flex-col justify-between rounded-md border border-stone-200 bg-white p-5 lg:col-span-7">
          <div>
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              Search Locations
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Structured locations ensure accurate city/locality filtering and
              analytics separate from user profile cities.
            </p>
          </div>
          <div className="relative mt-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter states, cities, or localities..."
              className="w-full rounded border border-stone-300 py-2.5 pr-3 pl-9 text-xs text-stone-900"
            />
          </div>
        </div>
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

      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-stone-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading locations...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* States */}
          <div className="rounded-md border border-stone-200 bg-white p-4">
            <h3 className="font-serif text-lg font-semibold text-stone-900">
              States ({states.length})
            </h3>
            <ul className="mt-3 divide-y divide-stone-100 text-xs">
              {states.map((s) => (
                <li
                  key={s._id}
                  className="flex items-center justify-between py-2"
                >
                  <div>
                    <span className="font-medium text-stone-900">{s.name}</span>
                    <span className="ml-1.5 text-stone-400">({s.country})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggle(s._id, "state", s.isActive)}
                    className={`rounded border px-2 py-0.5 text-[11px] ${
                      s.isActive
                        ? "border-forest-200 bg-forest-50 text-forest-800"
                        : "border-stone-300 bg-stone-100 text-stone-600"
                    }`}
                  >
                    {s.isActive ? "Active" : "Inactive"}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Cities */}
          <div className="rounded-md border border-stone-200 bg-white p-4">
            <h3 className="font-serif text-lg font-semibold text-stone-900">
              Cities ({cities.length})
            </h3>
            <ul className="mt-3 divide-y divide-stone-100 text-xs">
              {cities.map((c) => {
                const stateName =
                  typeof c.stateId === "object" ? c.stateId?.name : "";
                return (
                  <li
                    key={c._id}
                    className="flex items-center justify-between py-2"
                  >
                    <div>
                      <span className="font-medium text-stone-900">
                        {c.name}
                      </span>
                      {stateName && (
                        <span className="ml-1.5 text-stone-400">
                          • {stateName}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggle(c._id, "city", c.isActive)}
                      className={`rounded border px-2 py-0.5 text-[11px] ${
                        c.isActive
                          ? "border-forest-200 bg-forest-50 text-forest-800"
                          : "border-stone-300 bg-stone-100 text-stone-600"
                      }`}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Localities */}
          <div className="rounded-md border border-stone-200 bg-white p-4">
            <h3 className="font-serif text-lg font-semibold text-stone-900">
              Localities ({localities.length})
            </h3>
            <ul className="mt-3 divide-y divide-stone-100 text-xs">
              {localities.map((l) => {
                const cityName =
                  typeof l.cityId === "object" ? l.cityId?.name : "";
                return (
                  <li
                    key={l._id}
                    className="flex items-center justify-between py-2"
                  >
                    <div>
                      <span className="font-medium text-stone-900">
                        {l.name}
                      </span>
                      {cityName && (
                        <span className="ml-1.5 text-stone-400">
                          • {cityName}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleToggle(l._id, "locality", l.isActive)
                      }
                      className={`rounded border px-2 py-0.5 text-[11px] ${
                        l.isActive
                          ? "border-forest-200 bg-forest-50 text-forest-800"
                          : "border-stone-300 bg-stone-100 text-stone-600"
                      }`}
                    >
                      {l.isActive ? "Active" : "Inactive"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

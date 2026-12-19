"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Search,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import {
  fetchAdminUserDetail,
  fetchAdminUsers,
  updateAdminUserStatus,
} from "@/lib/api-client";
import {
  formatDateLabel,
  formatOwnedPropertyPrice,
  PROPERTY_STATUS_META,
} from "@/lib/formatters";
import { OwnedProperty, PaginationMeta, PropertyStatus } from "@/types/marketplace";

interface AdminUserRow {
  _id: string;
  name: string;
  mobile: string;
  email?: string;
  cityName: string | null;
  accountStatus: "active" | "suspended";
  createdAt: string;
  totalListings: number;
  publishedListings: number;
  pendingListings: number;
}

export default function AdminUsersPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedUser, setSelectedUser] = useState<{
    user: {
      _id: string;
      name: string;
      mobile: string;
      email?: string;
      cityId?: { _id: string; name: string } | null;
      accountStatus: "active" | "suspended";
      adminNotes?: string;
      createdAt: string;
    };
    properties: OwnedProperty[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminUsers({
        q: q.trim() || undefined,
        accountStatus: status !== "all" ? status : undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        limit: 20,
      });
      setUsers(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [q, status, from, to, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await fetchAdminUserDetail(id);
      setSelectedUser(res.data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load user details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async (user: AdminUserRow) => {
    const nextStatus = user.accountStatus === "active" ? "suspended" : "active";
    const confirmed = window.confirm(
      nextStatus === "suspended"
        ? `Suspend ${user.mobile}? Their published listings will be moved to inactive.`
        : `Reactivate ${user.mobile}?`
    );
    if (!confirmed) return;

    setActionBusy(user._id);
    try {
      await updateAdminUserStatus(user._id, { accountStatus: nextStatus });
      await loadUsers();
      if (selectedUser?.user._id === user._id) {
        await openDetail(user._id);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update user status."
      );
    } finally {
      setActionBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-md border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, mobile, email..."
            className="w-full rounded border border-stone-300 py-2 pr-3 pl-9 text-xs text-stone-900"
          />
        </div>
        <select
          aria-label="Account status filter"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <input
          aria-label="Registered from date"
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
        />
        <input
          aria-label="Registered to date"
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 px-3 py-2 text-xs text-stone-900"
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

      {/* Table */}
      <div className="overflow-hidden rounded-md border border-stone-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-14 text-sm text-stone-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading users...</span>
          </div>
        ) : users.length === 0 ? (
          <p className="py-12 text-center text-sm text-stone-500">
            No registered users match your filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">User City</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">Listings (Tot / Pub / Pend)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-medium text-stone-900">
                      {u.name || "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-800">
                      {u.mobile}
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {u.email || "—"}
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {u.cityName || "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-600">
                      {formatDateLabel(u.createdAt)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-700">
                      {u.totalListings} / {u.publishedListings} /{" "}
                      {u.pendingListings}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-medium capitalize ${
                          u.accountStatus === "active"
                            ? "border-forest-200 bg-forest-50 text-forest-800"
                            : "border-red-200 bg-red-50 text-red-800"
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(u._id)}
                          className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-800 hover:bg-stone-100"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy === u._id}
                          onClick={() => handleToggleStatus(u)}
                          className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium ${
                            u.accountStatus === "active"
                              ? "border-red-200 text-red-700 hover:bg-red-50"
                              : "border-forest-200 text-forest-700 hover:bg-forest-50"
                          }`}
                        >
                          {u.accountStatus === "active" ? (
                            <>
                              <UserX className="h-3 w-3" aria-hidden="true" />
                              <span>Suspend</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3 w-3" aria-hidden="true" />
                              <span>Reactivate</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-stone-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            users)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-stone-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-stone-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      {(selectedUser || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-md border border-stone-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h2 className="font-serif text-2xl font-semibold text-stone-900">
                User Details &amp; Listings
              </h2>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close modal"
                className="rounded p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {detailLoading || !selectedUser ? (
              <div className="py-12 text-center text-sm text-stone-500">
                Loading details...
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                <div className="grid grid-cols-2 gap-3 rounded border border-stone-200 bg-stone-50 p-4 text-xs">
                  <div>
                    <span className="text-stone-500">Name:</span>{" "}
                    <strong className="text-stone-900">
                      {selectedUser.user.name || "—"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500">Mobile:</span>{" "}
                    <strong className="text-stone-900 tabular-nums">
                      {selectedUser.user.mobile}
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500">Email:</span>{" "}
                    <strong className="text-stone-900">
                      {selectedUser.user.email || "—"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500">Status:</span>{" "}
                    <strong className="capitalize text-stone-900">
                      {selectedUser.user.accountStatus}
                    </strong>
                  </div>
                </div>

                <div>
                  <h3 className="font-serif text-lg font-semibold text-stone-900">
                    Submitted Properties ({selectedUser.properties.length})
                  </h3>
                  {selectedUser.properties.length === 0 ? (
                    <p className="mt-2 text-xs text-stone-500">
                      This user has not submitted any properties yet.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {selectedUser.properties.map((p) => {
                        const meta =
                          PROPERTY_STATUS_META[p.status as PropertyStatus] ||
                          PROPERTY_STATUS_META.pending;
                        return (
                          <div
                            key={p._id}
                            className="flex items-center justify-between rounded border border-stone-200 p-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-stone-900">
                                {p.title}
                              </p>
                              <p className="text-stone-600 tabular-nums">
                                {formatOwnedPropertyPrice(p)} &bull;{" "}
                                {p.locationSnapshot?.locality},{" "}
                                {p.locationSnapshot?.city}
                              </p>
                            </div>
                            <span
                              className={`rounded border px-2 py-0.5 text-[11px] font-medium ${meta.className}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

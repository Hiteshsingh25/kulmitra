"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { fetchAdminAuditLogs } from "@/lib/api-client";
import { PaginationMeta } from "@/types/marketplace";

interface AuditRow {
  _id: string;
  actorType: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  requestId?: string;
  reason?: string;
  beforeSummary?: Record<string, unknown>;
  afterSummary?: Record<string, unknown>;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [actorType, setActorType] = useState("all");
  const [entityType, setEntityType] = useState("all");
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 30,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminAuditLogs({
        actorType: actorType !== "all" ? actorType : undefined,
        entityType: entityType !== "all" ? entityType : undefined,
        page,
        limit: 30,
      });
      setLogs(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load audit logs."
      );
    } finally {
      setLoading(false);
    }
  }, [actorType, entityType, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 rounded-md border border-stone-200 bg-white p-4">
        <select
          aria-label="Actor filter"
          value={actorType}
          onChange={(e) => {
            setActorType(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Actors</option>
          <option value="admin">Super Admin</option>
          <option value="user">User</option>
          <option value="system">System</option>
        </select>

        <select
          aria-label="Entity filter"
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Entities</option>
          <option value="property">Property</option>
          <option value="user">User</option>
          <option value="enquiry">Enquiry</option>
          <option value="category">Category</option>
          <option value="site_content">Site Content</option>
          <option value="super_admin">Super Admin</option>
        </select>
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

      <div className="overflow-hidden rounded-md border border-stone-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-14 text-sm text-stone-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading audit logs...</span>
          </div>
        ) : logs.length === 0 ? (
          <p className="py-12 text-center text-sm text-stone-500">
            No audit events recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Details / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 tabular-nums text-stone-600">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3 capitalize text-stone-800">
                      {log.actorType}
                    </td>
                    <td className="px-4 py-3 font-semibold text-stone-900">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-stone-700">
                      {log.entityType}{" "}
                      <span className="text-[11px] text-stone-400">
                        ({log.entityId})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {log.reason && (
                        <p className="text-red-700">Reason: {log.reason}</p>
                      )}
                      {log.afterSummary && (
                        <code className="block max-w-md truncate text-[11px] text-stone-500">
                          {JSON.stringify(log.afterSummary)}
                        </code>
                      )}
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
            Page {pagination.page} of {pagination.totalPages}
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
    </div>
  );
}

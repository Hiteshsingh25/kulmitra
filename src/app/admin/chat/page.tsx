"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  Search,
  Unlock,
} from "lucide-react";
import { ChatConversationPane } from "@/components/chat/ChatConversationPane";
import {
  fetchAdminChatMessages,
  fetchAdminChatThreads,
  sendAdminChatMessage,
  updateAdminChatThreadStatus,
} from "@/lib/api-client";
import { formatDateLabel, PURPOSE_LABELS } from "@/lib/formatters";
import {
  ChatMessageItem,
  ChatThreadItem,
  ChatThreadStatus,
} from "@/types/marketplace";

export default function AdminChatPage() {
  const [ownerTypeFilter, setOwnerTypeFilter] = useState<"all" | "kulmitr" | "user">(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | ChatThreadStatus>(
    "all"
  );
  const [q, setQ] = useState("");
  const [threads, setThreads] = useState<ChatThreadItem[]>([]);
  const [selectedThread, setSelectedThread] = useState<ChatThreadItem | null>(
    null
  );
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminChatThreads({
        ownerType: ownerTypeFilter !== "all" ? ownerTypeFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        q: q.trim() || undefined,
        limit: 50,
      });
      setThreads(res.data);
      return res.data;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load chat threads."
      );
      return [];
    } finally {
      setLoading(false);
    }
  }, [ownerTypeFilter, statusFilter, q]);

  const openThread = useCallback(async (threadId: string) => {
    setLoadingMessages(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminChatMessages(threadId);
      setSelectedThread(res.data.thread);
      setMessages(res.data.messages);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === res.data.thread.id ? { ...res.data.thread, unreadCount: 0 } : t
        )
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to load messages."
      );
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    loadThreads().then((list) => {
      if (list.length > 0 && !selectedThread) {
        openThread(list[0].id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerTypeFilter, statusFilter, q]);

  const handleRefreshSelected = useCallback(async () => {
    if (!selectedThread) return;
    const res = await fetchAdminChatMessages(selectedThread.id);
    setSelectedThread(res.data.thread);
    setMessages(res.data.messages);
    setThreads((prev) =>
      prev.map((t) => (t.id === res.data.thread.id ? res.data.thread : t))
    );
  }, [selectedThread]);

  const handleSendMessage = async (body: string) => {
    if (!selectedThread) return;
    const res = await sendAdminChatMessage(selectedThread.id, body);
    setSelectedThread(res.data.thread);
    setMessages((prev) => [...prev, res.data.message]);
    setThreads((prev) =>
      prev.map((t) => (t.id === res.data.thread.id ? res.data.thread : t))
    );
  };

  const handleToggleThreadStatus = async () => {
    if (!selectedThread) return;
    const nextStatus: ChatThreadStatus =
      selectedThread.status === "active" ? "closed" : "active";
    setUpdatingStatus(true);
    setErrorMsg(null);
    try {
      const res = await updateAdminChatThreadStatus(
        selectedThread.id,
        nextStatus
      );
      setSelectedThread(res.data.thread);
      setThreads((prev) =>
        prev.map((t) => (t.id === res.data.thread.id ? res.data.thread : t))
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update thread status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-md border border-stone-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search property, city, message..."
            className="w-full rounded border border-stone-300 py-2 pr-3 pl-9 text-xs text-stone-900"
          />
        </div>

        <select
          aria-label="Listing owner type filter"
          value={ownerTypeFilter}
          onChange={(e) =>
            setOwnerTypeFilter(e.target.value as "all" | "kulmitr" | "user")
          }
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Property Chats</option>
          <option value="kulmitr">KulMitra Inventory (Reply Enabled)</option>
          <option value="user">User-Owned Listings (Moderation)</option>
        </select>

        <select
          aria-label="Thread status filter"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | ChatThreadStatus)
          }
          className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
        >
          <option value="all">All Thread Statuses</option>
          <option value="active">Active</option>
          <option value="closed">Closed</option>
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

      {loading ? (
        <div className="flex items-center justify-center rounded-md border border-stone-200 bg-white py-16 text-sm text-stone-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading property chats...</span>
        </div>
      ) : threads.length === 0 ? (
        <div className="rounded-md border border-stone-200 bg-white px-6 py-14 text-center">
          <MessageCircle
            className="mx-auto h-10 w-10 text-stone-400"
            aria-hidden="true"
          />
          <h2 className="mt-4 font-serif text-2xl font-semibold text-stone-900">
            No chat threads found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs text-stone-600">
            Conversations started by users on KulMitra or owner listings appear
            here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Thread List */}
          <div className="rounded-md border border-stone-200 bg-white lg:col-span-5 xl:col-span-4">
            <div className="max-h-[580px] divide-y divide-stone-100 overflow-y-auto">
              {threads.map((t) => {
                const active = selectedThread?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => openThread(t.id)}
                    className={`w-full p-4 text-left transition-colors ${
                      active ? "bg-forest-50/70" : "hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              t.ownerType === "kulmitr"
                                ? "border-forest-200 bg-forest-50 text-forest-800"
                                : "border-stone-200 bg-stone-50 text-stone-700"
                            }`}
                          >
                            {t.ownerType === "kulmitr" ? "KulMitra" : "User Listing"}
                          </span>
                          {t.status === "closed" && (
                            <span className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                              Closed
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs font-semibold text-stone-900">
                          {t.propertySnapshot.title}
                        </p>
                        <p className="truncate text-[11px] text-stone-600">
                          {t.initiatorLabel} ↔ {t.ownerLabel}
                        </p>
                      </div>

                      {t.unreadCount > 0 && t.ownerType === "kulmitr" && (
                        <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-terracotta-600 px-1.5 text-[10px] font-semibold text-white tabular-nums">
                          {t.unreadCount}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-stone-500">
                      <span className="truncate">
                        {t.lastMessageText || "No messages yet"}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {formatDateLabel(t.lastMessageAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conversation Pane */}
          <div className="lg:col-span-7 xl:col-span-8">
            {!selectedThread ? (
              <div className="flex h-96 items-center justify-center rounded-md border border-stone-200 bg-white text-sm text-stone-500">
                Select a chat thread to inspect or reply.
              </div>
            ) : loadingMessages && messages.length === 0 ? (
              <div className="flex h-96 items-center justify-center rounded-md border border-stone-200 bg-white text-sm text-stone-500">
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Loading messages...</span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-stone-200 bg-white px-4 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-serif text-lg font-semibold text-stone-900">
                        {selectedThread.propertySnapshot.title}
                      </h2>
                      <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                        {PURPOSE_LABELS[selectedThread.propertySnapshot.purpose]}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600">
                      {selectedThread.initiatorLabel} ↔{" "}
                      {selectedThread.ownerLabel} •{" "}
                      {selectedThread.propertySnapshot.locality},{" "}
                      {selectedThread.propertySnapshot.city}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/property/${selectedThread.propertySnapshot.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100"
                    >
                      <span>Listing</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={handleToggleThreadStatus}
                      className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                        selectedThread.status === "active"
                          ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          : "border-forest-200 bg-forest-50 text-forest-800 hover:bg-forest-100"
                      }`}
                    >
                      {selectedThread.status === "active" ? (
                        <>
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          <span>Close Chat</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3 w-3" aria-hidden="true" />
                          <span>Reopen Chat</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <ChatConversationPane
                  thread={selectedThread}
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  onRefresh={handleRefreshSelected}
                  canSend={
                    selectedThread.status === "active" &&
                    selectedThread.ownerType === "kulmitr"
                  }
                  disabledNotice="User-owned listing chats are answered directly by the property owner. Admins can moderate or close the thread."
                  heightClass="h-[420px]"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

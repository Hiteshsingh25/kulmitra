"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MessageCircle,
  Search,
} from "lucide-react";
import { ChatConversationPane } from "@/components/chat/ChatConversationPane";
import {
  fetchChatThreadMessages,
  fetchMyChatThreads,
  sendChatMessage,
} from "@/lib/api-client";
import { formatDateLabel, PURPOSE_LABELS } from "@/lib/formatters";
import { ChatMessageItem, ChatThreadItem } from "@/types/marketplace";

function DashboardChatInner() {
  const searchParams = useSearchParams();
  const initialThreadId = searchParams.get("thread");

  const [threads, setThreads] = useState<ChatThreadItem[]>([]);
  const [selectedThread, setSelectedThread] = useState<ChatThreadItem | null>(
    null
  );
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetchMyChatThreads({ limit: 50 });
      setThreads(res.data);
      return res.data;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load your conversations."
      );
      return [];
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const openThread = useCallback(async (threadId: string) => {
    setLoadingMessages(true);
    setErrorMsg(null);
    try {
      const res = await fetchChatThreadMessages(threadId);
      setSelectedThread(res.data.thread);
      setMessages(res.data.messages);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === res.data.thread.id ? { ...res.data.thread, unreadCount: 0 } : t
        )
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to load chat messages."
      );
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadThreads().then((list) => {
      if (!active || list.length === 0) return;
      const target =
        (initialThreadId && list.find((t) => t.id === initialThreadId)) ||
        list[0];
      if (target) {
        openThread(target.id);
      }
    });
    return () => {
      active = false;
    };
  }, [loadThreads, openThread, initialThreadId]);

  const handleRefreshSelected = useCallback(async () => {
    if (!selectedThread) return;
    const res = await fetchChatThreadMessages(selectedThread.id);
    setSelectedThread(res.data.thread);
    setMessages(res.data.messages);
    setThreads((prev) =>
      prev.map((t) => (t.id === res.data.thread.id ? res.data.thread : t))
    );
  }, [selectedThread]);

  const handleSendMessage = async (body: string) => {
    if (!selectedThread) return;
    const res = await sendChatMessage(selectedThread.id, body);
    setSelectedThread(res.data.thread);
    setMessages((prev) => [...prev, res.data.message]);
    setThreads((prev) =>
      prev
        .map((t) => (t.id === res.data.thread.id ? res.data.thread : t))
        .sort(
          (a, b) =>
            new Date(b.lastMessageAt).getTime() -
            new Date(a.lastMessageAt).getTime()
        )
    );
  };

  const filteredThreads = threads.filter((t) => {
    if (!searchQuery.trim()) return true;
    const needle = searchQuery.trim().toLowerCase();
    return (
      t.propertySnapshot.title.toLowerCase().includes(needle) ||
      t.counterpartLabel.toLowerCase().includes(needle) ||
      t.propertySnapshot.city.toLowerCase().includes(needle) ||
      t.lastMessageText.toLowerCase().includes(needle)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Property Messages
          </h2>
          <p className="mt-1 text-xs text-stone-600">
            Chat with property owners, buyers, or the KulMitra team. Phone
            numbers are hidden in chat—use Request Callback to arrange calls.
          </p>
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

      {loadingThreads ? (
        <div className="flex items-center justify-center rounded-md border border-stone-200 bg-white py-16 text-sm text-stone-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading your conversations...</span>
        </div>
      ) : threads.length === 0 ? (
        <div className="rounded-md border border-stone-200 bg-white px-6 py-14 text-center">
          <MessageCircle
            className="mx-auto h-10 w-10 text-stone-400"
            aria-hidden="true"
          />
          <h3 className="mt-4 font-serif text-2xl font-semibold text-stone-900">
            No conversations yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
            Browse properties and click &ldquo;Chat Now&rdquo; on any listing to
            message the owner or KulMitra team. Messages on your own listings
            will also appear here.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/buy"
              className="rounded bg-forest-700 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-forest-800"
            >
              Browse Properties
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Thread List */}
          <div className="rounded-md border border-stone-200 bg-white lg:col-span-5 xl:col-span-4">
            <div className="border-b border-stone-200 p-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search property or person..."
                  className="w-full rounded border border-stone-300 bg-stone-50/50 py-2 pr-3 pl-8 text-xs text-stone-900 focus:border-forest-700 focus:bg-white"
                />
              </div>
            </div>

            <div className="max-h-[540px] divide-y divide-stone-100 overflow-y-auto">
              {filteredThreads.length === 0 ? (
                <p className="p-6 text-center text-xs text-stone-500">
                  No chats match your search.
                </p>
              ) : (
                filteredThreads.map((t) => {
                  const active = selectedThread?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => openThread(t.id)}
                      className={`w-full p-4 text-left transition-colors ${
                        active
                          ? "bg-forest-50/70"
                          : "hover:bg-stone-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-stone-900">
                              {t.counterpartLabel}
                            </span>
                            <span className="shrink-0 rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-medium text-stone-600">
                              {t.viewerRole === "owner"
                                ? "Your Listing"
                                : t.ownerType === "kulmitr"
                                  ? "KulMitra"
                                  : "Owner"}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs font-medium text-forest-800">
                            {t.propertySnapshot.title}
                          </p>
                        </div>

                        {t.unreadCount > 0 && (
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
                })
              )}
            </div>
          </div>

          {/* Active Conversation */}
          <div className="lg:col-span-7 xl:col-span-8">
            {!selectedThread ? (
              <div className="flex h-96 items-center justify-center rounded-md border border-stone-200 bg-white text-sm text-stone-500">
                Select a conversation to view messages.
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
                      <h3 className="font-serif text-lg font-semibold text-stone-900">
                        {selectedThread.counterpartLabel}
                      </h3>
                      <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                        {PURPOSE_LABELS[selectedThread.propertySnapshot.purpose]}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600">
                      {selectedThread.propertySnapshot.title} •{" "}
                      {selectedThread.propertySnapshot.locality},{" "}
                      {selectedThread.propertySnapshot.city}
                    </p>
                  </div>

                  <Link
                    href={`/property/${selectedThread.propertySnapshot.slug}`}
                    className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100"
                  >
                    <span>View Property</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>

                <ChatConversationPane
                  thread={selectedThread}
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  onRefresh={handleRefreshSelected}
                  canSend={selectedThread.status === "active"}
                  callbackHref={`/property/${selectedThread.propertySnapshot.slug}`}
                  heightClass="h-[400px]"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-16 text-sm text-stone-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading messages...</span>
        </div>
      }
    >
      <DashboardChatInner />
    </Suspense>
  );
}

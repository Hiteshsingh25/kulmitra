"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MessageCircle,
  X,
} from "lucide-react";
import { ChatConversationPane } from "@/components/chat/ChatConversationPane";
import {
  ApiError,
  fetchChatThreadMessages,
  fetchCurrentUser,
  sendChatMessage,
  startOrOpenPropertyChat,
} from "@/lib/api-client";
import {
  ChatMessageItem,
  ChatThreadItem,
  UserProfile,
} from "@/types/marketplace";

interface PropertyChatWidgetProps {
  propertyId: string;
  propertySlug: string;
  shareToken?: string;
  sourceLabel: "KulMitra" | "User Listing";
}

export function PropertyChatWidget({
  propertyId,
  propertySlug,
  shareToken,
  sourceLabel,
}: PropertyChatWidgetProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [isOwnProperty, setIsOwnProperty] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [thread, setThread] = useState<ChatThreadItem | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenChat = async () => {
    setErrorMsg(null);
    setLoadingChat(true);
    try {
      const res = await startOrOpenPropertyChat({ propertyId, shareToken });
      setThread(res.data.thread);
      setMessages(res.data.messages);
      setChatOpen(true);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CANNOT_CHAT_OWN_PROPERTY") {
        setIsOwnProperty(true);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : "Unable to open property chat."
        );
      }
    } finally {
      setLoadingChat(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    if (!thread) return;
    const res = await fetchChatThreadMessages(thread.id);
    setThread(res.data.thread);
    setMessages(res.data.messages);
  }, [thread]);

  const handleSendMessage = async (body: string) => {
    if (!thread) return;
    const res = await sendChatMessage(thread.id, body);
    setThread(res.data.thread);
    setMessages((prev) => [...prev, res.data.message]);
  };

  const counterpartText =
    sourceLabel === "KulMitra" ? "KulMitra Team" : "Property Owner";

  return (
    <div className="rounded-md border border-stone-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
            Direct Property Chat
          </p>
          <h3 className="mt-1 font-serif text-xl font-semibold text-stone-900">
            Chat with {counterpartText}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-stone-600">
            Discuss property details without sharing personal phone numbers in
            chat.
          </p>
        </div>
        {chatOpen && (
          <button
            type="button"
            onClick={() => setChatOpen(false)}
            aria-label="Close chat"
            className="rounded p-1 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!authChecked ? (
        <div className="mt-4 flex items-center gap-2 text-xs text-stone-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>Checking account status...</span>
        </div>
      ) : !user ? (
        <div className="mt-4">
          <Link
            href={`/login?redirect=${encodeURIComponent(
              shareToken ? `/share/${shareToken}` : `/property/${propertySlug}`
            )}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded border border-forest-700 bg-forest-50 px-4 py-2.5 text-xs font-semibold text-forest-800 transition-colors hover:bg-forest-100"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Sign in to Start Chat</span>
          </Link>
        </div>
      ) : isOwnProperty ? (
        <div className="mt-4 rounded border border-stone-200 bg-stone-50 p-3 text-xs text-stone-700">
          <p>This is your own listing. View buyer messages in your inbox.</p>
          <Link
            href="/dashboard/chat"
            className="mt-2 inline-flex items-center gap-1 font-semibold text-forest-700 hover:underline"
          >
            <span>Open Messages Inbox</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      ) : !chatOpen || !thread ? (
        <div className="mt-4">
          <button
            type="button"
            disabled={loadingChat}
            onClick={handleOpenChat}
            className="inline-flex w-full items-center justify-center gap-2 rounded border border-forest-700 bg-forest-50 px-4 py-2.5 text-xs font-semibold text-forest-800 transition-colors hover:bg-forest-100 disabled:opacity-60"
          >
            {loadingChat ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{loadingChat ? "Opening chat..." : "Chat Now"}</span>
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          <ChatConversationPane
            thread={thread}
            messages={messages}
            onSendMessage={handleSendMessage}
            onRefresh={handleRefresh}
            canSend={thread.status === "active"}
            heightClass="h-72"
          />
          <div className="flex justify-end">
            <Link
              href={`/dashboard/chat?thread=${encodeURIComponent(thread.id)}`}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-forest-700 hover:underline"
            >
              <span>Open in full Messages inbox</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, Lock, Send, ShieldAlert } from "lucide-react";
import { ChatMessageItem, ChatThreadItem } from "@/types/marketplace";

interface ChatConversationPaneProps {
  thread: ChatThreadItem;
  messages: ChatMessageItem[];
  onSendMessage: (body: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  canSend?: boolean;
  disabledNotice?: string;
  callbackHref?: string;
  heightClass?: string;
}

function formatMessageTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatConversationPane({
  thread,
  messages,
  onSendMessage,
  onRefresh,
  canSend = true,
  disabledNotice,
  callbackHref,
  heightClass = "h-80",
}: ChatConversationPaneProps) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef<number>(messages.length);

  // Scroll to bottom when thread changes or new messages arrive
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (messages.length >= prevCountRef.current) {
      el.scrollTop = el.scrollHeight;
    }
    prevCountRef.current = messages.length;
  }, [messages.length, thread.id]);

  // Poll gently for new messages while conversation is open
  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        onRefresh().catch(() => {});
      }
    }, 4500);
    return () => clearInterval(interval);
  }, [onRefresh, thread.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !canSend || sending) return;

    setErrorMsg(null);
    setSending(true);
    try {
      await onSendMessage(trimmed);
      setDraft("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to send message right now."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white">
      {/* Privacy Notice */}
      <div className="flex items-start gap-2 border-b border-stone-200 bg-amber-50/70 px-3.5 py-2.5 text-[11px] leading-snug text-amber-950">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-800" aria-hidden="true" />
        <span>
          Phone numbers and WhatsApp/Telegram links are blocked in chat for
          privacy. Need a phone call?{" "}
          {callbackHref ? (
            <Link
              href={callbackHref}
              className="font-semibold underline underline-offset-2 hover:text-forest-800"
            >
              Request a Callback
            </Link>
          ) : (
            <span className="font-semibold">Use Request Callback.</span>
          )}
        </span>
      </div>

      {/* Message List */}
      <div
        ref={listRef}
        className={`${heightClass} overflow-y-auto bg-stone-50/40 p-4 space-y-3`}
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center">
            <p className="max-w-xs text-xs text-stone-500">
              No messages yet. Say hello and ask about availability, amenities,
              or scheduling a visit.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.isMine ? "items-end" : "items-start"
              }`}
            >
              <span className="mb-1 px-1 text-[10px] font-medium text-stone-500">
                {msg.isMine ? "You" : msg.senderName} •{" "}
                {formatMessageTime(msg.createdAt)}
              </span>
              <div
                className={`max-w-[85%] rounded-md px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                  msg.isMine
                    ? "bg-forest-700 text-stone-50"
                    : "border border-stone-200 bg-white text-stone-900"
                }`}
              >
                {msg.body}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Error / Blocked Contact Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 border-t border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Composer */}
      {thread.status === "closed" ? (
        <div className="flex items-center gap-2 border-t border-stone-200 bg-stone-100 px-4 py-3 text-xs text-stone-600">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>This conversation has been closed by KulMitra.</span>
        </div>
      ) : !canSend ? (
        <div className="flex items-center gap-2 border-t border-stone-200 bg-stone-100 px-4 py-3 text-xs text-stone-600">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {disabledNotice || "Messaging is unavailable in this view."}
          </span>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 border-t border-stone-200 bg-white p-3"
        >
          <textarea
            rows={2}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Write a message (no phone numbers)..."
            maxLength={2000}
            className="min-h-[42px] flex-1 resize-none rounded border border-stone-300 bg-stone-50/50 px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex h-[42px] shrink-0 items-center justify-center gap-1.5 rounded bg-forest-700 px-4 text-xs font-medium text-stone-50 transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Send</span>
          </button>
        </form>
      )}
    </div>
  );
}

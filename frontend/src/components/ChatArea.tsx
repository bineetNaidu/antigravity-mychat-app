"use client";

import { Info, AlertCircle, RefreshCw, Send, ShieldAlert } from "lucide-react";
import React from "react";

interface User {
  id: string;
  username: string;
  avatarBg: string;
  isOnline?: boolean;
  lastSeen?: number | null;
}

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  isSending?: boolean;
}

type AccentTheme = "blue" | "violet" | "emerald" | "amber";

interface ChatAreaProps {
  me: User | null;
  activeFriend: User;
  messages: Message[];
  friendTyping: boolean;
  messageInput: string;
  setMessageInput: (val: string) => void;
  handleSendMessage: (e: React.FormEvent) => void;
  handleTyping: (e: React.ChangeEvent<HTMLInputElement>) => void;
  setShowDetails: (show: boolean | ((p: boolean) => boolean)) => void;
  showDetails: boolean;
  theme: AccentTheme;
  messageFilter: string;
  showFilterBar: boolean;
  setShowFilterBar: (show: boolean) => void;
  setMessageFilter: (filter: string) => void;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  getInitials: (name: string) => string;
  getActiveStatusText: (friend: User) => string;
}

const THEME_ACCENT_GRADIENTS = {
  blue: "from-blue-500 to-indigo-600",
  violet: "from-purple-500 to-rose-500",
  emerald: "from-emerald-400 to-teal-600",
  amber: "from-amber-400 to-orange-600",
};

const THEME_ACCENT_HOVER_GRADIENTS = {
  blue: "hover:shadow-blue-500/20",
  violet: "hover:shadow-rose-500/20",
  emerald: "hover:shadow-teal-500/20",
  amber: "hover:shadow-orange-500/20",
};

export default function ChatArea({
  me,
  activeFriend,
  messages,
  friendTyping,
  messageInput,
  setMessageInput,
  handleSendMessage,
  handleTyping,
  setShowDetails,
  showDetails,
  theme,
  messageFilter,
  showFilterBar,
  setShowFilterBar,
  setMessageFilter,
  messagesEndRef,
  getInitials,
  getActiveStatusText,
}: ChatAreaProps) {
  const filteredMessages = messages.filter((m) =>
    m.content.toLowerCase().includes(messageFilter.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-white/[0.005] select-none min-w-0">
      {/* Top Header Card */}
      <div className="h-16 border-b border-white/5 px-6 flex items-center justify-between z-15 shrink-0">
        <div 
          onClick={() => setShowDetails((prev) => !prev)}
          className="flex items-center gap-3 cursor-pointer group min-w-0"
          title="Toggle Details Drawer"
        >
          <div className="relative shrink-0">
            <div
              style={{ background: activeFriend.avatarBg }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-extrabold text-xs shadow-inner shadow-black/20"
            >
              {getInitials(activeFriend.username)}
            </div>
            <span
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#090b11] ${
                activeFriend.isOnline ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" : "bg-slate-600"
              }`}
            />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-slate-200 group-hover:text-white transition-colors truncate">
              {activeFriend.username}
            </h3>
            <p className="text-[9px] text-slate-400 font-medium truncate">
              {getActiveStatusText(activeFriend)}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowDetails((p) => !p)}
          className={`p-2 rounded-xl bg-white/5 border border-white/5 text-slate-400 hover:text-slate-200 cursor-pointer hover:bg-white/10 transition-all ${
            showDetails ? "ring-2 ring-white/15" : ""
          } shrink-0`}
          title="Toggle Sidebar Info Drawer"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>

      {/* Filter/Search active bar */}
      {showFilterBar && (
        <div className="px-6 py-2 bg-blue-500/5 border-b border-blue-500/10 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-blue-400" />
            <span>
              Filtering messages matching: <strong className="text-slate-200">"{messageFilter}"</strong>
            </span>
          </div>
          <button
            onClick={() => {
              setMessageFilter("");
              setShowFilterBar(false);
            }}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300"
          >
            Clear Filter
          </button>
        </div>
      )}

      {/* Messages Scroll List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 min-w-0">
        {filteredMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
            <ShieldAlert className="w-8 h-8 text-slate-600 mb-2" />
            <p className="text-xs font-medium text-slate-500">No messages found</p>
            <p className="text-[10px] text-slate-600 mt-0.5">Send a message to begin chatting!</p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isMe = msg.senderId === me?.id;
            return (
              <div
                key={msg.id}
                className={`flex w-full select-text ${isMe ? "justify-end animate-slide-up" : "justify-start animate-fade-in"}`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm shadow-xl relative group ${
                    isMe
                      ? `bg-gradient-to-tr ${THEME_ACCENT_GRADIENTS[theme]} text-white border border-white/10 rounded-tr-sm`
                      : "bg-white/5 border border-white/5 text-slate-200 rounded-tl-sm"
                  }`}
                >
                  <p className="leading-relaxed font-medium break-words text-xs">{msg.content}</p>
                  
                  <div className="flex items-center justify-end gap-1 mt-1.5 opacity-65 text-[8px] font-semibold text-slate-300 select-none">
                    <span>
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {isMe && (
                      <div className="shrink-0 ml-0.5">
                        {msg.isSending ? (
                          <RefreshCw className="w-2.5 h-2.5 animate-spin text-white/70" />
                        ) : msg.isRead ? (
                          <span className="text-cyan-300 font-extrabold drop-shadow-[0_0_4px_rgba(34,211,238,0.5)]">✓✓</span>
                        ) : (
                          <span className="text-white/60">✓</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicators */}
      {friendTyping && (
        <div className="px-6 py-2 flex items-center gap-2 select-none animate-pulse shrink-0">
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
          <span className="text-[10px] font-semibold text-slate-500 lowercase">
            {activeFriend.username} is typing...
          </span>
        </div>
      )}

      {/* Input Message Form */}
      <form onSubmit={handleSendMessage} className="p-4 border-t border-white/5 bg-[#0d0e15]/20 flex gap-3 z-15 shrink-0">
        <input
          type="text"
          placeholder={`Message ${activeFriend.username}...`}
          value={messageInput}
          onChange={handleTyping}
          className="flex-1 px-4 py-3 rounded-2xl text-xs text-slate-100 placeholder-slate-600 glass-input focus:outline-none"
        />
        <button
          type="submit"
          disabled={!messageInput.trim()}
          className={`px-5 rounded-2xl bg-gradient-to-tr ${THEME_ACCENT_GRADIENTS[theme]} text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all duration-300 ${THEME_ACCENT_HOVER_GRADIENTS[theme]}`}
        >
          Send <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}

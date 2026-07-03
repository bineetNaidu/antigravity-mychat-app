"use client";

import { X, Activity, Calendar, UserMinus, Search } from "lucide-react";

interface User {
  id: string;
  username: string;
  avatarBg: string;
  isOnline?: boolean;
  lastSeen?: number | null;
}

interface DetailsDrawerProps {
  activeFriend: User;
  showDetails: boolean;
  setShowDetails: (show: boolean) => void;
  messageFilter: string;
  setMessageFilter: (filter: string) => void;
  setShowFilterBar: (show: boolean) => void;
  handleUnfriend: () => void;
  getInitials: (name: string) => string;
  getActiveStatusText: (friend: User) => string;
}

export default function DetailsDrawer({
  activeFriend,
  showDetails,
  setShowDetails,
  messageFilter,
  setMessageFilter,
  setShowFilterBar,
  handleUnfriend,
  getInitials,
  getActiveStatusText,
}: DetailsDrawerProps) {
  if (!showDetails) return null;

  return (
    <aside className="w-72 border-l border-white/5 bg-white/[0.01] backdrop-blur-3xl flex flex-col h-full items-center p-6 select-none shrink-0 animate-fade-in relative z-20 shadow-2xl">
      <div className="flex justify-between items-center w-full mb-6 pb-3 border-b border-white/5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Details</span>
        <button 
          onClick={() => setShowDetails(false)} 
          className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Large Initials Card */}
      <div
        style={{ background: activeFriend.avatarBg }}
        className="w-20 h-20 rounded-3xl flex items-center justify-center text-white font-extrabold text-2xl shadow-xl shadow-black/30 mb-4 border border-white/10"
      >
        {getInitials(activeFriend.username)}
      </div>

      <h4 className="text-sm font-bold text-slate-200 mb-1">{activeFriend.username}</h4>
      
      {/* Relative status badge */}
      <span className={`px-2 py-0.5 rounded text-[9px] font-semibold flex items-center gap-1 ${
        activeFriend.isOnline ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-500/10 text-slate-400"
      }`}>
        <Activity className="w-3 h-3" />
        {activeFriend.isOnline ? "Online" : "Offline"}
      </span>

      {/* Message Search inside Details Drawer */}
      <div className="w-full mt-6">
        <p className="text-[10px] text-slate-500 uppercase font-semibold mb-1.5">Search in Conversation</p>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search messages..."
            value={messageFilter}
            onChange={(e) => {
              setMessageFilter(e.target.value);
              if (e.target.value.trim()) {
                setShowFilterBar(true);
              } else {
                setShowFilterBar(false);
              }
            }}
            className="w-full pl-8 pr-3 py-2 rounded-xl text-xs text-slate-100 placeholder-slate-600 glass-input focus:outline-none"
          />
          {messageFilter && (
            <button
              onClick={() => {
                setMessageFilter("");
                setShowFilterBar(false);
              }}
              className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Metadata log card */}
      <div className="w-full bg-white/5 rounded-2xl border border-white/5 p-4 space-y-3.5 mt-6">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-4 h-4 text-slate-500" />
          <div>
            <p className="text-[10px] text-slate-500 uppercase font-semibold">Current State</p>
            <p className="text-xs text-slate-300 font-medium">
              {getActiveStatusText(activeFriend)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Activity className="w-4 h-4 text-slate-500" />
          <div>
            <p className="text-[10px] text-slate-500 uppercase font-semibold">Relationship</p>
            <p className="text-xs text-slate-300 font-medium">Connected Friends</p>
          </div>
        </div>
      </div>

      {/* Drawer Actions */}
      <div className="w-full mt-auto">
        <button
          onClick={handleUnfriend}
          className="w-full py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/10 text-rose-400 hover:text-rose-300 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <UserMinus className="w-4 h-4" /> Unfriend Connection
        </button>
      </div>
    </aside>
  );
}

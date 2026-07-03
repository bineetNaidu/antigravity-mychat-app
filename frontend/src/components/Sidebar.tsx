"use client";

import {
  Sparkles,
  Bell,
  Check,
  X,
  LogOut,
  VolumeX,
  Volume2,
  MessageCircle,
  Compass,
  Search,
  ChevronRight,
  UserPlus,
} from "lucide-react";

interface User {
  id: string;
  username: string;
  avatarBg: string;
  isOnline?: boolean;
  lastSeen?: number | null;
  lastMessage?: {
    senderId: string;
    content: string;
  } | null;
  unreadCount?: number;
}

interface FriendRequestNotification {
  id: string;
  sender: User;
}

type AccentTheme = "blue" | "violet" | "emerald" | "amber";

interface SidebarProps {
  me: User | null;
  sidebarWidth: number;
  sidebarTab: "chats" | "explore";
  setSidebarTab: (tab: "chats" | "explore") => void;
  sidebarFilter: string;
  setSidebarFilter: (filter: string) => void;
  searchQuery: string;
  searchResults: User[];
  handleSearch: (val: string) => void;
  sendFriendRequest: (userId: string) => void;
  notifications: FriendRequestNotification[];
  showNotifications: boolean;
  setShowNotifications: (show: boolean) => void;
  acceptRequest: (id: string) => void;
  declineRequest: (id: string) => void;
  handleLogout: () => void;
  isMuted: boolean;
  toggleMuted: () => void;
  theme: AccentTheme;
  updateTheme: (t: AccentTheme) => void;
  activeFriend: User | null;
  setActiveFriend: (friend: User) => void;
  filteredFriends: User[];
  getInitials: (name: string) => string;
  getActiveStatusText: (friend: User) => string;
  startResizing: (e: React.MouseEvent) => void;
}

const THEME_ACCENT_GRADIENTS = {
  blue: "from-blue-500 to-indigo-600",
  violet: "from-purple-500 to-rose-500",
  emerald: "from-emerald-400 to-teal-600",
  amber: "from-amber-400 to-orange-600",
};

export default function Sidebar({
  me,
  sidebarWidth,
  sidebarTab,
  setSidebarTab,
  sidebarFilter,
  setSidebarFilter,
  searchQuery,
  searchResults,
  handleSearch,
  sendFriendRequest,
  notifications,
  showNotifications,
  setShowNotifications,
  acceptRequest,
  declineRequest,
  handleLogout,
  isMuted,
  toggleMuted,
  theme,
  updateTheme,
  activeFriend,
  setActiveFriend,
  filteredFriends,
  getInitials,
  getActiveStatusText,
  startResizing,
}: SidebarProps) {
  const isCompact = sidebarWidth === 72;

  return (
    <aside 
      className="border-r border-white/5 flex flex-col h-full bg-white/[0.01] backdrop-blur-xl transition-all duration-75 relative select-none shrink-0"
      style={{ width: sidebarWidth }}
    >
      {/* Header */}
      <div className={`p-5 flex items-center justify-between border-b border-white/5 ${isCompact ? "flex-col gap-4 py-6" : ""}`}>
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-lg bg-gradient-to-tr ${THEME_ACCENT_GRADIENTS[theme]} flex items-center justify-center`}>
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          {!isCompact && <span className="font-bold tracking-tight text-white text-lg">PulseChat</span>}
        </div>
        
        <div className={`flex items-center ${isCompact ? "flex-col gap-3.5" : "gap-2.5"}`}>
          {/* Audio feedback mute controller */}
          <button
            onClick={toggleMuted}
            className="p-2 rounded-xl hover:bg-white/5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            title={isMuted ? "Unmute audio clicks" : "Mute audio clicks"}
          >
            {isMuted ? <VolumeX className="w-4.5 h-4.5" /> : <Volume2 className="w-4.5 h-4.5" />}
          </button>

          {/* Notifications bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 rounded-xl hover:bg-white/5 transition-all relative cursor-pointer text-slate-400 hover:text-slate-200"
            >
              <Bell className="w-4.5 h-4.5" />
              {notifications.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 text-[8px] font-bold text-white rounded-full flex items-center justify-center shadow-lg shadow-rose-500/30">
                  {notifications.length}
                </span>
              )}
            </button>

            {/* Notifications dropdown list */}
            {showNotifications && (
              <div className={`absolute w-80 rounded-2xl border border-white/10 bg-[#141620]/95 backdrop-blur-2xl p-4 shadow-2xl z-[60] animate-fade-in ${
                isCompact ? "left-14 top-2" : "top-12 right-[-100px]"
              }`}>
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5 mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    Notifications
                    {notifications.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[9px] font-semibold">
                        {notifications.length} request{notifications.length > 1 ? "s" : ""}
                      </span>
                    )}
                  </h4>
                  {notifications.length > 0 && (
                    <span className="text-[10px] text-slate-500">Tap to action</span>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-2.5 text-slate-500">
                      <Bell className="w-5 h-5 opacity-40" />
                    </div>
                    <p className="text-xs font-semibold text-slate-400">All caught up!</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">No pending requests</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
                    {notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between gap-3 hover:bg-white/10 transition-all"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            style={{ background: notif.sender.avatarBg }}
                            className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-inner shadow-black/20 shrink-0"
                          >
                            {getInitials(notif.sender.username)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-200 truncate">
                              {notif.sender.username}
                            </p>
                            <p className="text-[9px] text-slate-400">wants to connect</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => acceptRequest(notif.id)}
                            className={`p-1.5 rounded-lg bg-gradient-to-tr ${THEME_ACCENT_GRADIENTS[theme]} text-white cursor-pointer shadow-md transition-colors`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => declineRequest(notif.id)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 cursor-pointer border border-white/5 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* User profile & Accent Theme Switcher */}
      {!isCompact && me && (
        <div className="p-4 mx-4 my-2 rounded-2xl bg-white/5 border border-white/5 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div
              style={{ background: me.avatarBg }}
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-inner shadow-black/20"
            >
              {getInitials(me.username)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-200 truncate">{me.username}</p>
              <span className="text-[10px] text-blue-400 font-medium tracking-wide uppercase">Online</span>
            </div>
          </div>

          {/* Accent Color Morpher dots */}
          <div className="border-t border-white/5 pt-2.5 flex items-center justify-between">
            <span className="text-[9px] font-bold tracking-wider text-slate-500 uppercase">Accent Theme</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateTheme("blue")}
                className={`w-3.5 h-3.5 rounded-full bg-blue-500 cursor-pointer border ${theme === "blue" ? "border-white" : "border-transparent"}`}
              />
              <button
                onClick={() => updateTheme("violet")}
                className={`w-3.5 h-3.5 rounded-full bg-purple-500 cursor-pointer border ${theme === "violet" ? "border-white" : "border-transparent"}`}
              />
              <button
                onClick={() => updateTheme("emerald")}
                className={`w-3.5 h-3.5 rounded-full bg-emerald-500 cursor-pointer border ${theme === "emerald" ? "border-white" : "border-transparent"}`}
              />
              <button
                onClick={() => updateTheme("amber")}
                className={`w-3.5 h-3.5 rounded-full bg-amber-500 cursor-pointer border ${theme === "amber" ? "border-white" : "border-transparent"}`}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab controls */}
      {!isCompact && (
        <div className="p-1 mx-4 mt-2 mb-1 rounded-xl bg-white/5 border border-white/5 flex relative select-none">
          <div 
            className="absolute top-1 bottom-1 rounded-lg bg-white/10 shadow transition-all duration-300 ease-out"
            style={{ 
              width: "calc(50% - 6px)", 
              left: sidebarTab === "chats" ? "6px" : "calc(50%)" 
            }}
          />
          <button
            onClick={() => setSidebarTab("chats")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer relative z-10 transition-colors duration-300 ${
              sidebarTab === "chats" ? "text-white" : "text-slate-400"
            }`}
          >
            <MessageCircle className="w-4 h-4" /> Chats
          </button>
          <button
            onClick={() => setSidebarTab("explore")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer relative z-10 transition-colors duration-300 ${
              sidebarTab === "explore" ? "text-white" : "text-slate-400"
            }`}
          >
            <Compass className="w-4 h-4" /> Explore
          </button>
        </div>
      )}

      {/* Dynamic Tab Body */}
      {sidebarTab === "chats" ? (
        <>
          {/* Filter chats input */}
          {!isCompact && (
            <div className="px-4 py-2">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-600" />
                <input
                  type="text"
                  placeholder="Filter conversations..."
                  value={sidebarFilter}
                  onChange={(e) => setSidebarFilter(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl text-xs text-slate-100 placeholder-slate-600 glass-input"
                />
              </div>
            </div>
          )}

          {/* Chats List */}
          <div className={`flex-1 overflow-y-auto space-y-1 pb-4 ${isCompact ? "px-1 pt-4" : "px-2"}`}>
            {filteredFriends.length === 0 ? (
              !isCompact && (
                <div className="p-8 text-center">
                  <p className="text-xs text-slate-500">No active chats found</p>
                  <p className="text-[10px] text-slate-600 mt-1">Go to "Explore" to search and add users</p>
                </div>
              )
            ) : (
              filteredFriends.map((friend) => (
                <button
                  key={friend.id}
                  onClick={() => setActiveFriend(friend)}
                  className={`w-full rounded-2xl flex items-center transition-all duration-200 cursor-pointer relative hover:scale-[1.01] active:scale-[0.99] ${
                    isCompact ? "p-2.5 justify-center" : "p-3 gap-3"
                  } ${
                    activeFriend?.id === friend.id
                      ? "bg-white/10 shadow-xl border border-white/5"
                      : "hover:bg-white/5 border border-transparent"
                  }`}
                >
                  {activeFriend?.id === friend.id && (
                    <span className={`absolute left-0 top-3.5 bottom-3.5 w-1 bg-gradient-to-b ${THEME_ACCENT_GRADIENTS[theme]} rounded-r-md shadow-[0_0_12px_rgba(59,130,246,0.6)]`} />
                  )}
                  <div className="relative shrink-0">
                    <div
                      style={{ background: friend.avatarBg }}
                      className={`rounded-full flex items-center justify-center text-white font-extrabold shadow-inner shadow-black/20 ${
                        isCompact ? "w-9 h-9 text-xs" : "w-10 h-10 text-sm"
                      }`}
                    >
                      {getInitials(friend.username)}
                    </div>
                    {/* Live Online Badge */}
                    <span
                      className={`absolute bottom-0 right-0 rounded-full border-2 border-[#090b11] transition-colors duration-500 ${
                        isCompact ? "w-2.5 h-2.5" : "w-3 h-3"
                      } ${
                        friend.isOnline ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" : "bg-slate-600"
                      }`}
                    />
                  </div>
                  {!isCompact && (
                    <>
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-xs font-bold text-slate-200 truncate">{friend.username}</p>
                        <p className="text-[9px] text-slate-400 truncate mt-0.5">
                          {friend.lastMessage
                            ? (friend.lastMessage.senderId === me?.id ? "You: " : "") + friend.lastMessage.content
                            : "Tap to message"}
                        </p>
                      </div>
                      <div className="shrink-0 flex flex-col items-end gap-1">
                        {friend.unreadCount && friend.unreadCount > 0 ? (
                          <span className={`w-5 h-5 rounded-full bg-gradient-to-tr ${THEME_ACCENT_GRADIENTS[theme]} text-[10px] font-bold text-white flex items-center justify-center shadow-lg shadow-blue-500/30`}>
                            {friend.unreadCount}
                          </span>
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                        )}
                      </div>
                    </>
                  )}
                </button>
              ))
            )}
          </div>
        </>
      ) : (
        <>
          {/* Find new users search */}
          {!isCompact && (
            <div className="px-4 py-2">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-600" />
                <input
                  type="text"
                  placeholder="Find users by username..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl text-xs text-slate-100 placeholder-slate-600 glass-input"
                />
              </div>
            </div>
          )}

          {/* Global search results inside Sidebar */}
          <div className={`flex-1 overflow-y-auto space-y-2 pb-4 ${isCompact ? "px-1 pt-4" : "px-4"}`}>
            {isCompact ? (
              <div className="text-center text-slate-600 pt-2">
                <Compass className="w-5 h-5 mx-auto opacity-30" />
              </div>
            ) : !searchQuery ? (
              <div className="p-8 text-center text-slate-500">
                <Compass className="w-7 h-7 mx-auto opacity-20 mb-2" />
                <p className="text-xs">Type a username to send them a connection request.</p>
              </div>
            ) : searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 p-4 text-center">No users matched your query</p>
            ) : (
              searchResults.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all duration-200"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      style={{ background: user.avatarBg }}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-inner shadow-black/20 shrink-0"
                    >
                      {getInitials(user.username)}
                    </div>
                    <span className="text-xs font-semibold text-slate-200 truncate">{user.username}</span>
                  </div>
                  <button
                    onClick={() => sendFriendRequest(user.id)}
                    className={`p-2 rounded-xl bg-gradient-to-tr ${THEME_ACCENT_GRADIENTS[theme]} text-white cursor-pointer transition-colors`}
                  >
                    <UserPlus className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Logout at bottom of sidebar */}
      <div className="p-4 border-t border-white/5 bg-[#0d0e15]/20 flex flex-col gap-2">
        <button
          onClick={handleLogout}
          className={`w-full py-2.5 rounded-xl hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            isCompact ? "px-0" : ""
          }`}
        >
          <LogOut className="w-4 h-4" />
          {!isCompact && <span>Log Out</span>}
        </button>
      </div>

      {/* Sidebar Resize drag Handle */}
      <div 
        onMouseDown={startResizing}
        className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-blue-500/20 active:bg-blue-500/50 transition-colors z-30"
      />
    </aside>
  );
}

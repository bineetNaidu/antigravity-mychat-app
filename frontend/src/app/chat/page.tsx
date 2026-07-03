"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import io, { Socket } from "socket.io-client";
import { audioSynth } from "../../utils/audio";

import Toast from "../../components/Toast";
import WelcomeOrb from "../../components/WelcomeOrb";
import Sidebar from "../../components/Sidebar";
import ChatArea from "../../components/ChatArea";
import DetailsDrawer from "../../components/DetailsDrawer";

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

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  isSending?: boolean;
}

interface FriendRequestNotification {
  id: string;
  sender: User;
}

interface ToastMessage {
  message: string;
  type: "success" | "error";
}

type AccentTheme = "blue" | "violet" | "emerald" | "amber";

const THEME_MESH_SPHERES = {
  blue: {
    sphere1: "bg-blue-600/30",
    sphere2: "bg-indigo-600/30",
    sphere3: "bg-cyan-500/20",
  },
  violet: {
    sphere1: "bg-purple-600/30",
    sphere2: "bg-rose-500/30",
    sphere3: "bg-fuchsia-600/20",
  },
  emerald: {
    sphere1: "bg-emerald-500/30",
    sphere2: "bg-teal-600/30",
    sphere3: "bg-cyan-600/20",
  },
  amber: {
    sphere1: "bg-amber-500/30",
    sphere2: "bg-orange-600/30",
    sphere3: "bg-yellow-500/20",
  },
};

export default function ChatPage() {
  const router = useRouter();
  const [me, setMe] = useState<User | null>(null);
  const [friends, setFriends] = useState<User[]>([]);
  const [activeFriend, setActiveFriend] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<FriendRequestNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loadingChat, setLoadingChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Resizable sidebar states
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const isResizing = useRef(false);

  // Right-hand drawer collapsible state
  const [showDetails, setShowDetails] = useState(false);

  // Custom morphing accent theme state
  const [theme, setTheme] = useState<AccentTheme>("blue");

  // Audio system mute state
  const [isMuted, setIsMuted] = useState(false);

  // Expanded chat features states
  const [isTyping, setIsTyping] = useState(false);
  const [isFriendTyping, setIsFriendTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [messageFilter, setMessageFilter] = useState("");
  const [showFilterBar, setShowFilterBar] = useState(false);
  
  // Custom Toast state
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Sidebar unified tab manager
  const [sidebarTab, setSidebarTab] = useState<"chats" | "explore">("chats");
  const [sidebarFilter, setSidebarFilter] = useState("");

  const apiHost = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Drag-to-resize sidebar calculations
  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    isResizing.current = true;
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", stopResizing);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing.current) return;
    const newWidth = e.clientX;
    if (newWidth < 180) {
      setSidebarWidth(72); // Snaps to Compact/Icon mode
    } else if (newWidth > 400) {
      setSidebarWidth(400);
    } else {
      setSidebarWidth(newWidth);
    }
  };

  const stopResizing = () => {
    isResizing.current = false;
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", stopResizing);
  };

  // Cleanup resize listeners
  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", stopResizing);
    };
  }, []);

  // Helper fetch function to always include cookies and Authorization headers
  const fetchWithCreds = (url: string, options: RequestInit = {}) => {
    const userStr = typeof window !== "undefined" ? localStorage.getItem("chat_user") : null;
    const token = userStr ? JSON.parse(userStr).token : "";
    
    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(url, {
      ...options,
      headers,
      credentials: "include",
    });
  };

  // Load custom theme choice on mount
  useEffect(() => {
    const storedTheme = localStorage.getItem("aura_theme") as AccentTheme;
    if (storedTheme) setTheme(storedTheme);
    const storedMute = localStorage.getItem("aura_muted");
    if (storedMute) setIsMuted(storedMute === "true");
  }, []);

  // Listen for Escape key to close active chat
  useEffect(() => {
    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveFriend(null);
        setShowDetails(false);
      }
    };
    window.addEventListener("keydown", handleEscapeKey);
    return () => {
      window.removeEventListener("keydown", handleEscapeKey);
    };
  }, []);

  // Update theme setting
  const updateTheme = (newTheme: AccentTheme) => {
    setTheme(newTheme);
    localStorage.setItem("aura_theme", newTheme);
    showToast(`Accent theme morphed to ${newTheme}!`, "success");
  };

  // Toggle Mute Audio
  const toggleMuted = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    localStorage.setItem("aura_muted", nextMuted.toString());
    showToast(nextMuted ? "Sound muted" : "Sound enabled", "success");
  };

  // Check auth
  useEffect(() => {
    const userStr = localStorage.getItem("chat_user");
    if (!userStr) {
      router.push("/");
      return;
    }
    const user: User = JSON.parse(userStr);
    setMe(user);

    // Setup Socket connection
    const newSocket = io(apiHost, {
      auth: { userId: user.id },
    });

    setSocket(newSocket);

    // Socket listeners
    newSocket.on("friend_request_received", (notification: FriendRequestNotification) => {
      setNotifications((prev) => [...prev, notification]);
      showToast(`New friend request from ${notification.sender.username}!`, "success");
      if (!isMuted) audioSynth.playPop();
    });

    newSocket.on("friend_request_accepted", () => {
      fetchFriends();
      fetchNotifications();
      showToast("Friend request accepted!", "success");
      if (!isMuted) audioSynth.playPop();
    });

    // Presence updates
    newSocket.on("presence_change", ({ userId, isOnline, lastSeen }) => {
      setFriends((prev) =>
        prev.map((f) => (f.id === userId ? { ...f, isOnline, lastSeen } : f))
      );
      setActiveFriend((prev) =>
        prev && prev.id === userId ? { ...prev, isOnline, lastSeen } : prev
      );
    });

    // Typing indicators
    newSocket.on("typing_start", ({ senderId }) => {
      if (activeFriend && activeFriend.id === senderId) {
        setIsFriendTyping(true);
      }
    });

    newSocket.on("typing_stop", ({ senderId }) => {
      if (activeFriend && activeFriend.id === senderId) {
        setIsFriendTyping(false);
      }
    });

    // Unfriend listener
    newSocket.on("unfriended", ({ friendId }) => {
      if (activeFriend && activeFriend.id === friendId) {
        setActiveFriend(null);
        setShowDetails(false);
        showToast("Conversation ended.", "error");
      }
      fetchFriends();
    });

    // Read receipts listener
    newSocket.on("messages_read", ({ readerId }) => {
      if (activeFriend && activeFriend.id === readerId) {
        setMessages((prev) =>
          prev.map((msg) => (msg.senderId === user.id ? { ...msg, isRead: true } : msg))
        );
      }
    });

    return () => {
      newSocket.close();
    };
  }, [router, activeFriend?.id, isMuted]);

  const fetchFriends = async () => {
    try {
      const res = await fetchWithCreds(`${apiHost}/api/friends`);
      if (res.ok) {
        const data = await res.json();
        setFriends(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetchWithCreds(`${apiHost}/api/friends/requests/pending`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Run on load
  useEffect(() => {
    fetchFriends();
    fetchNotifications();
  }, []);

  // Fetch messages when active friend changes
  useEffect(() => {
    if (!activeFriend) return;
    // Instantly reset unread count of active conversation
    setFriends((prev) =>
      prev.map((f) => (f.id === activeFriend.id ? { ...f, unreadCount: 0 } : f))
    );
    const fetchMessages = async () => {
      setLoadingChat(true);
      try {
        const res = await fetchWithCreds(`${apiHost}/api/messages/${activeFriend.id}`);
        if (res.ok) {
          const data = await res.json();
          setMessages(data);
          // Mark all received messages as read
          markMessagesAsRead();
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingChat(false);
      }
    };
    fetchMessages();
    setIsFriendTyping(false); // reset typing status for new chat
    setMessageFilter("");
    setShowFilterBar(false);

    if (socket) {
      const roomName = [me?.id, activeFriend.id].sort().join("-");
      socket.emit("join_chat", roomName);
    }
  }, [activeFriend, me?.id, socket]);

  // Real-time socket message handler
  useEffect(() => {
    if (!socket) return;
    
    const handleNewMessage = (msg: Message) => {
      if (
        (msg.senderId === me?.id && msg.receiverId === activeFriend?.id) ||
        (msg.senderId === activeFriend?.id && msg.receiverId === me?.id)
      ) {
        setMessages((prev) => {
          // If message is from me, replace the optimistic placeholder
          if (msg.senderId === me?.id) {
            const hasOptimistic = prev.some((m) => m.isSending && m.content === msg.content);
            if (hasOptimistic) {
              let replaced = false;
              return prev.map((m) => {
                if (!replaced && m.isSending && m.content === msg.content) {
                  replaced = true;
                  return msg;
                }
                return m;
              });
            }
          }
          return [...prev, msg];
        });
        // If we are currently actively viewing this chat, mark incoming message as read
        if (msg.senderId === activeFriend?.id) {
          markMessagesAsRead();
        }
      }

      // Update sidebar's last message and unread badge count in real-time
      const talkerId = msg.senderId === me?.id ? msg.receiverId : msg.senderId;
      setFriends((prev) =>
        prev.map((f) => {
          if (f.id === talkerId) {
            const isCurrentlySelected = activeFriend && activeFriend.id === talkerId;
            const newUnreadCount = (isCurrentlySelected || msg.senderId === me?.id)
              ? 0
              : (f.unreadCount || 0) + 1;

            return {
              ...f,
              lastMessage: {
                senderId: msg.senderId,
                content: msg.content,
              },
              unreadCount: newUnreadCount,
            };
          }
          return f;
        })
      );

      // Play soft haptic audio feedback
      if (msg.senderId !== me?.id) {
        if (!isMuted) audioSynth.playPop();
      }
    };

    socket.on("new_message", handleNewMessage);
    return () => {
      socket.off("new_message", handleNewMessage);
    };
  }, [socket, activeFriend, me, isMuted]);

  // Mark active messages as read
  const markMessagesAsRead = async () => {
    if (!activeFriend) return;
    try {
      await fetchWithCreds(`${apiHost}/api/messages/read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendId: activeFriend.id }),
      });
    } catch (err) {
      console.error(err);
    }
  };

  // Scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isFriendTyping]);

  // Emit typing socket signals
  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setMessageInput(val);
    if (!socket || !activeFriend) return;

    if (val.trim() === "") {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      setIsTyping(false);
      socket.emit("typing_stop", { receiverId: activeFriend.id });
      return;
    }

    if (!isTyping) {
      setIsTyping(true);
      socket.emit("typing_start", { receiverId: activeFriend.id });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit("typing_stop", { receiverId: activeFriend.id });
    }, 2000);
  };

  // Search users
  const handleSearch = async (val: string) => {
    setSearchQuery(val);
    if (!val.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetchWithCreds(`${apiHost}/api/users/search?query=${encodeURIComponent(val)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Send friend request
  const sendFriendRequest = async (receiverId: string) => {
    try {
      const res = await fetchWithCreds(`${apiHost}/api/friends/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId }),
      });
      if (res.ok) {
        showToast("Friend request sent successfully!", "success");
        setSearchQuery("");
        setSearchResults([]);
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to send friend request", "error");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Accept request
  const acceptRequest = async (requestId: string) => {
    try {
      const res = await fetchWithCreds(`${apiHost}/api/friends/request/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId }),
      });
      if (res.ok) {
        fetchFriends();
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Decline request
  const declineRequest = async (requestId: string) => {
    try {
      const res = await fetchWithCreds(`${apiHost}/api/friends/request/decline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId }),
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Unfriend friend
  const handleUnfriend = async () => {
    if (!activeFriend) return;
    
    try {
      const res = await fetchWithCreds(`${apiHost}/api/friends/unfriend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendId: activeFriend.id }),
      });
      if (res.ok) {
        setActiveFriend(null);
        setShowDetails(false);
        fetchFriends();
        showToast("Friend removed", "success");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Send Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = messageInput.trim();
    if (!content || !activeFriend || !me) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    setIsTyping(false);
    if (socket) {
      socket.emit("typing_stop", { receiverId: activeFriend.id });
    }

    const tempMessage: Message = {
      id: `temp-${Date.now()}`,
      senderId: me.id,
      receiverId: activeFriend.id,
      content,
      createdAt: new Date().toISOString(),
      isRead: false,
      isSending: true,
    };

    setMessages((prev) => [...prev, tempMessage]);
    setMessageInput("");

    setFriends((prev) =>
      prev.map((f) =>
        f.id === activeFriend.id
          ? {
              ...f,
              lastMessage: {
                senderId: me.id,
                content,
              },
            }
          : f
      )
    );

    if (!isMuted) audioSynth.playSwoosh();

    try {
      const res = await fetchWithCreds(`${apiHost}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId: activeFriend.id,
          content,
        }),
      });
      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== tempMessage.id));
        
        if (res.status === 429) {
          const data = await res.json();
          showToast(data.error || "Too many messages! Please slow down.", "error");
        } else {
          showToast("Failed to send message", "error");
        }
      }
    } catch (err) {
      console.error(err);
      setMessages((prev) => prev.filter((m) => m.id !== tempMessage.id));
      showToast("Connection issue, could not send message", "error");
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await fetchWithCreds(`${apiHost}/api/auth/logout`, { method: "POST" });
      localStorage.removeItem("chat_user");
      router.push("/");
    } catch (err) {
      console.error(err);
    }
  };

  // Get Initials for Avatars
  const getInitials = (name: string) => {
    if (!name) return "?";
    return name.slice(0, 2).toUpperCase();
  };

  // Format presence active info
  const getActiveStatusText = (friend: User) => {
    if (friend.isOnline) return "Active now";
    if (!friend.lastSeen) return "Offline";
    
    const diffMs = Date.now() - friend.lastSeen;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return "Away just now";
    if (diffMins < 60) return `Active ${diffMins}m ago`;
    if (diffHours < 24) return `Active ${diffHours}h ago`;
    return "Active yesterday";
  };

  // Filter friends list
  const filteredFriends = friends.filter((f) =>
    f.username.toLowerCase().includes(sidebarFilter.toLowerCase())
  );

  return (
    <div className="flex-1 flex h-full relative overflow-hidden select-none bg-[#090b11]">
      
      {/* Background drifting fluid blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className={`absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full ${THEME_MESH_SPHERES[theme].sphere1} blur-[120px] animate-[float-slow_25s_infinite_ease-in-out]`} />
        <div className={`absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full ${THEME_MESH_SPHERES[theme].sphere2} blur-[120px] animate-[float-reverse_25s_infinite_ease-in-out]`} />
        <div className={`absolute top-[40%] left-[30%] w-[35%] h-[35%] rounded-full ${THEME_MESH_SPHERES[theme].sphere3} blur-[100px] animate-[float-slow_20s_infinite_ease-in-out_2s]`} />
      </div>

      {/* Floating alert Toast */}
      {toast && <Toast message={toast.message} type={toast.type} />}

      <div className="flex-1 flex h-full relative z-10 glass-panel rounded-none border-none">
        
        {/* Resizable Sidebar */}
        <Sidebar
          me={me}
          sidebarWidth={sidebarWidth}
          sidebarTab={sidebarTab}
          setSidebarTab={setSidebarTab}
          sidebarFilter={sidebarFilter}
          setSidebarFilter={setSidebarFilter}
          searchQuery={searchQuery}
          searchResults={searchResults}
          handleSearch={handleSearch}
          sendFriendRequest={sendFriendRequest}
          notifications={notifications}
          showNotifications={showNotifications}
          setShowNotifications={setShowNotifications}
          acceptRequest={acceptRequest}
          declineRequest={declineRequest}
          handleLogout={handleLogout}
          isMuted={isMuted}
          toggleMuted={toggleMuted}
          theme={theme}
          updateTheme={updateTheme}
          activeFriend={activeFriend}
          setActiveFriend={setActiveFriend}
          filteredFriends={filteredFriends}
          getInitials={getInitials}
          getActiveStatusText={getActiveStatusText}
          startResizing={startResizing}
        />

        {/* Central Chat Viewport */}
        {activeFriend ? (
          <ChatArea
            me={me}
            activeFriend={activeFriend}
            messages={messages}
            friendTyping={isFriendTyping}
            messageInput={messageInput}
            setMessageInput={setMessageInput}
            handleSendMessage={handleSendMessage}
            handleTyping={handleTyping}
            setShowDetails={setShowDetails}
            showDetails={showDetails}
            theme={theme}
            messageFilter={messageFilter}
            showFilterBar={showFilterBar}
            setShowFilterBar={setShowFilterBar}
            setMessageFilter={setMessageFilter}
            messagesEndRef={messagesEndRef}
            getInitials={getInitials}
            getActiveStatusText={getActiveStatusText}
          />
        ) : (
          <WelcomeOrb theme={theme} />
        )}

        {/* Details Drawer Overlay */}
        {activeFriend && (
          <DetailsDrawer
            activeFriend={activeFriend}
            showDetails={showDetails}
            setShowDetails={setShowDetails}
            messageFilter={messageFilter}
            setMessageFilter={setMessageFilter}
            setShowFilterBar={setShowFilterBar}
            handleUnfriend={handleUnfriend}
            getInitials={getInitials}
            getActiveStatusText={getActiveStatusText}
          />
        )}

      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";

export default function Messages() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");

  const [conversations, setConversations] = useState([]);
  const [selectedPeerId, setSelectedPeerId] = useState(() => {
    const paramId = searchParams.get("peerId");
    return paramId ? Number(paramId) : null;
  });
  const [chatSession, setChatSession] = useState(null);
  const [liveRemaining, setLiveRemaining] = useState(60);
  const [messageText, setMessageText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!user.id) {
      navigate("/login");
    }
  }, [user.id, navigate]);

  const fetchConversations = async () => {
    if (!user.id) return;
    try {
      const res = await fetch(`http://localhost:8080/api/messages/conversations?userId=${user.id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        const list = data.data || [];
        setConversations(list);
        if (!selectedPeerId && list.length > 0) {
          setSelectedPeerId(list[0].peer.id);
        }
      }
    } catch (err) {
      console.error("Failed to fetch conversations:", err);
    } finally {
      setIsLoadingList(false);
    }
  };

  const fetchChatSession = async (peerId) => {
    if (!user.id || !peerId) return;
    try {
      const res = await fetch(`http://localhost:8080/api/messages/chat?user1=${user.id}&user2=${peerId}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setChatSession(data.data);
        if (data.data.remainingSeconds >= 0) {
          setLiveRemaining(data.data.remainingSeconds);
        }
        setErrorBanner("");
      }
    } catch (err) {
      console.error("Failed to fetch chat session:", err);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [user.id]);

  // Sync URL peerId param
  useEffect(() => {
    const paramId = searchParams.get("peerId");
    if (paramId && Number(paramId) !== selectedPeerId) {
      setSelectedPeerId(Number(paramId));
    }
  }, [searchParams]);

  // Load selected chat & poll every 2.5 seconds for live updates
  useEffect(() => {
    if (!selectedPeerId) return;
    fetchChatSession(selectedPeerId);

    const pollInterval = setInterval(() => {
      fetchChatSession(selectedPeerId);
      fetchConversations();
    }, 2500);

    return () => clearInterval(pollInterval);
  }, [selectedPeerId, user.id]);

  // 1-second client countdown timer when trial is active and user is not connected
  useEffect(() => {
    if (!chatSession) return;
    if (chatSession.connectionStatus === "CONNECTED") return;
    if (!chatSession.trialStarted) return;
    if (liveRemaining <= 0) return;

    const timer = setInterval(() => {
      setLiveRemaining((prev) => {
        if (prev <= 1) {
          // Immediately re-sync with backend to trigger locked state cleanly
          fetchChatSession(selectedPeerId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [chatSession?.trialStarted, chatSession?.connectionStatus, selectedPeerId, liveRemaining]);

  // Scroll to bottom when messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatSession?.messages?.length]);

  const handleSelectPeer = (peerId) => {
    setSelectedPeerId(peerId);
    setSearchParams({ peerId: String(peerId) });
    setErrorBanner("");
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedPeerId || isSending) return;

    setIsSending(true);
    setErrorBanner("");

    try {
      const res = await fetch("http://localhost:8080/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId: user.id,
          receiverId: selectedPeerId,
          content: messageText.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessageText("");
        setChatSession(data.data);
        if (data.data.remainingSeconds >= 0) {
          setLiveRemaining(data.data.remainingSeconds);
        }
        fetchConversations();
      } else {
        setErrorBanner(data.message || "Could not send message.");
        fetchChatSession(selectedPeerId);
      }
    } catch (err) {
      setErrorBanner("Could not connect to backend server.");
    } finally {
      setIsSending(false);
    }
  };

  const handleSendConnectionRequest = async () => {
    if (!selectedPeerId) return;
    try {
      const res = await fetch("http://localhost:8080/api/connections/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId: user.id,
          receiverId: selectedPeerId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchChatSession(selectedPeerId);
        fetchConversations();
      } else {
        alert(data.message || "Failed to send connection request.");
      }
    } catch (err) {
      alert("Could not connect to backend server.");
    }
  };

  const handleAcceptRequest = async () => {
    if (!chatSession?.pendingRequestId) return;
    try {
      const res = await fetch("http://localhost:8080/api/connections/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: chatSession.pendingRequestId,
          currentUserId: user.id,
          action: "ACCEPT",
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchChatSession(selectedPeerId);
        fetchConversations();
      } else {
        alert(data.message || "Failed to accept request.");
      }
    } catch (err) {
      alert("Could not connect to backend server.");
    }
  };

  const filteredConversations = conversations.filter((c) =>
    c.peer.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.peer.college?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.peer.company?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTimer = (sec) => {
    const s = Math.max(0, Number(sec) || 0);
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  const isLocked = chatSession?.locked || (chatSession?.connectionStatus !== "CONNECTED" && chatSession?.trialStarted && liveRemaining <= 0);
  const peer = chatSession?.peer;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <AppNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-8rem)]">
          
          {/* Left Sidebar: People & Conversations */}
          <aside className="md:col-span-4 border-r border-slate-200 flex flex-col bg-slate-50/50 h-full overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-white space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">💬 Campus Messages</h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {conversations.length} Members
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search alumni or students..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:border-blue-600 focus:bg-white outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {isLoadingList ? (
                <p className="text-xs text-slate-400 text-center py-8">Loading chats...</p>
              ) : filteredConversations.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">No members found.</p>
              ) : (
                filteredConversations.map((conv) => {
                  const p = conv.peer;
                  const isActive = p.id === selectedPeerId;

                  return (
                    <button
                      key={p.id}
                      onClick={() => handleSelectPeer(p.id)}
                      className={`w-full text-left p-3.5 flex items-center gap-3 transition-all cursor-pointer ${
                        isActive ? "bg-blue-50 border-l-4 border-blue-600" : "hover:bg-white"
                      }`}
                    >
                      {p.profilePicture ? (
                        <img
                          src={p.profilePicture}
                          alt={p.fullName}
                          className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shrink-0">
                          {p.fullName ? p.fullName.charAt(0).toUpperCase() : "U"}
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-sm font-bold text-slate-900 truncate">{p.fullName}</h4>
                          {conv.connectionStatus === "CONNECTED" ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 shrink-0">
                              ✓ Connected
                            </span>
                          ) : conv.locked ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 shrink-0">
                              🔒 Locked
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 shrink-0">
                              ⏱️ 1m Intro
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {conv.lastMessage ? conv.lastMessage : `${p.role === "ALUMNI" ? "💼 Alumni" : "🎓 Student"} • ${p.college}`}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Pane: Active Conversation */}
          <section className="md:col-span-8 flex flex-col h-full bg-white overflow-hidden">
            {!peer ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
                <span className="text-5xl">💬</span>
                <h3 className="text-lg font-extrabold text-slate-800">Select a Member to Start Chatting</h3>
                <p className="text-xs text-slate-500 max-w-md">
                  You can introduce yourself to any alumnus or student for 1 minute before needing an accepted connection request.
                </p>
              </div>
            ) : (
              <>
                {/* Chat Top Header */}
                <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
                  <div className="flex items-center gap-3">
                    {peer.profilePicture ? (
                      <img
                        src={peer.profilePicture}
                        alt={peer.fullName}
                        className="w-11 h-11 rounded-full object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">
                        {peer.fullName ? peer.fullName.charAt(0).toUpperCase() : "U"}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900">{peer.fullName}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          peer.role === "ALUMNI"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-blue-50 text-blue-800 border border-blue-200"
                        }`}>
                          {peer.role === "ALUMNI" ? "💼 Alumni" : "🎓 Student"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {peer.role === "ALUMNI" && peer.company
                          ? `${peer.designation || "Alumnus"} at ${peer.company} • ${peer.college}`
                          : `${peer.branch || "Member"} • ${peer.college}`}
                      </p>
                    </div>
                  </div>

                  {/* Quick Connection Action */}
                  <div>
                    {chatSession.connectionStatus === "CONNECTED" ? (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                        ✓ Connected (Unlimited Chat)
                      </span>
                    ) : chatSession.connectionStatus === "PENDING_SENT" ? (
                      <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">
                        ⏳ Request Sent
                      </span>
                    ) : chatSession.connectionStatus === "PENDING_RECEIVED" ? (
                      <button
                        onClick={handleAcceptRequest}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        ✓ Accept Request
                      </button>
                    ) : (
                      <button
                        onClick={handleSendConnectionRequest}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        + Send Connection Request
                      </button>
                    )}
                  </div>
                </div>

                {/* Live 1-Minute Intro Timer Banner (only if NOT connected) */}
                {chatSession.connectionStatus !== "CONNECTED" && (
                  <div className={`px-6 py-2.5 border-b text-xs font-semibold flex items-center justify-between gap-4 ${
                    isLocked
                      ? "bg-rose-50 border-rose-200 text-rose-800"
                      : chatSession.trialStarted
                      ? "bg-amber-50 border-amber-200 text-amber-900"
                      : "bg-blue-50 border-blue-200 text-blue-800"
                  }`}>
                    <div className="flex items-center gap-2">
                      <span>{isLocked ? "🔒" : "⏱️"}</span>
                      <span>
                        {isLocked
                          ? "1-Minute Intro Limit Reached! Connection required to continue chatting."
                          : chatSession.trialStarted
                          ? `1-Minute Intro Chat Active: Send a connection request to unlock unlimited messaging.`
                          : `1-Minute Intro Window: Once you send your first message, you have 60 seconds to chat without a connection.`}
                      </span>
                    </div>

                    {!isLocked && (
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-current/20 font-mono font-extrabold shrink-0">
                        {formatTimer(liveRemaining)}
                      </span>
                    )}
                  </div>
                )}

                {/* Progress Bar during countdown */}
                {chatSession.connectionStatus !== "CONNECTED" && chatSession.trialStarted && !isLocked && (
                  <div className="w-full h-1 bg-amber-100">
                    <div
                      className="h-full bg-amber-500 transition-all duration-1000"
                      style={{ width: `${Math.min(100, (liveRemaining / 60) * 100)}%` }}
                    />
                  </div>
                )}

                {/* Messages Stream */}
                <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-slate-50/40">
                  {chatSession.messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 space-y-2">
                      <span className="text-4xl">👋</span>
                      <p className="text-sm font-bold text-slate-700">Say hello to {peer.fullName}!</p>
                      <p className="text-xs max-w-sm">
                        {chatSession.connectionStatus === "CONNECTED"
                          ? "You are connected — enjoy unlimited messaging!"
                          : "Your 60-second intro timer starts as soon as you send the first message."}
                      </p>
                    </div>
                  ) : (
                    chatSession.messages.map((m) => {
                      const isMe = m.senderId === user.id;
                      return (
                        <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm shadow-2xs ${
                              isMe
                                ? "bg-blue-900 text-white rounded-br-xs"
                                : "bg-white border border-slate-200 text-slate-800 rounded-bl-xs"
                            }`}
                          >
                            <p className="leading-relaxed whitespace-pre-line">{m.content}</p>
                            <span className={`block text-[10px] mt-1 text-right ${isMe ? "text-blue-200" : "text-slate-400"}`}>
                              {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Error Alert if any */}
                {errorBanner && (
                  <div className="px-6 py-2 bg-rose-50 border-t border-rose-200 text-rose-700 text-xs font-semibold">
                    ⚠️ {errorBanner}
                  </div>
                )}

                {/* Bottom Input Bar OR Lock Screen */}
                {isLocked ? (
                  <div className="p-5 bg-slate-100 border-t border-slate-200 text-center space-y-3">
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-slate-900">
                        🔒 1-Minute Intro Chat Expired
                      </p>
                      <p className="text-xs text-slate-600 max-w-md mx-auto">
                        {chatSession.connectionStatus === "PENDING_SENT"
                          ? `You have already sent a connection request to ${peer.fullName}. Once they accept it, this chat will unlock automatically!`
                          : chatSession.connectionStatus === "PENDING_RECEIVED"
                          ? `${peer.fullName} has already sent you a connection request! Accept it to continue chatting.`
                          : `You can only chat for 1 minute without connecting. Send a connection request to ${peer.fullName} to continue talking!`}
                      </p>
                    </div>

                    {chatSession.connectionStatus === "PENDING_RECEIVED" ? (
                      <button
                        onClick={handleAcceptRequest}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
                      >
                        ✓ Accept Connection Request & Unlock Chat
                      </button>
                    ) : chatSession.connectionStatus === "PENDING_SENT" ? (
                      <span className="inline-block px-5 py-2.5 bg-amber-100 text-amber-900 font-bold text-xs rounded-xl border border-amber-300">
                        ⏳ Waiting for {peer.fullName} to accept your request...
                      </span>
                    ) : (
                      <button
                        onClick={handleSendConnectionRequest}
                        className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
                      >
                        + Send Connection Request to Continue Chatting
                      </button>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-200 bg-white flex items-center gap-3">
                    <input
                      type="text"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      placeholder={`Write a message to ${peer.fullName}...`}
                      className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                    />
                    <button
                      type="submit"
                      disabled={isSending || !messageText.trim()}
                      className="px-6 py-3 bg-blue-900 hover:bg-blue-800 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-xs transition-all cursor-pointer"
                    >
                      {isSending ? "..." : "Send →"}
                    </button>
                  </form>
                )}
              </>
            )}
          </section>

        </div>
      </main>
    </div>
  );
}

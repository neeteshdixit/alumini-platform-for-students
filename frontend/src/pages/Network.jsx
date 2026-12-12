import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import PendingRequestsWidget from "../components/network/PendingRequestsWidget";
import ConfirmModal from "../components/common/ConfirmModal";
import { useToast } from "../components/common/ToastProvider";
import { useRealtime } from "../context/RealtimeContext";

export default function Network() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const { subscribeEvent } = useRealtime();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");

  const [peers, setPeers] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [summary, setSummary] = useState({
    connectedPeerIds: [],
    pendingSent: {},
    pendingReceived: {},
    connectionsCount: 0,
  });
  const [followingIds, setFollowingIds] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") || "");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [confirmRemovePeer, setConfirmRemovePeer] = useState(null);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null) setSearchQuery(q);
  }, [searchParams]);

  const fetchNetworkState = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [sumRes, sentRes, followRes] = await Promise.all([
        fetch(`http://localhost:8080/api/connections/summary/${user.id}`),
        fetch(`http://localhost:8080/api/connections/sent/${user.id}`),
        fetch(`http://localhost:8080/api/follows/following-ids?userId=${user.id}`),
      ]);
      const sumData = await sumRes.json();
      const sentData = await sentRes.json();
      const followData = await followRes.json();

      if (sumRes.ok && sumData.success) setSummary(sumData.data);
      if (sentRes.ok && sentData.success) setSentRequests(sentData.data || []);
      if (followRes.ok && followData.success) setFollowingIds(new Set(followData.data || []));
    } catch (err) {}
  }, [user?.id]);

  const fetchPeers = useCallback(async () => {
    if (!user?.id) return;
    try {
      const endpoint = searchQuery.trim()
        ? `http://localhost:8080/api/profile/search?q=${encodeURIComponent(searchQuery.trim())}&viewerId=${user.id}&role=${roleFilter}`
        : `http://localhost:8080/api/profile/${user.id}/suggestions`;
      const res = await fetch(endpoint);
      const data = await res.json();
      if (res.ok && data.success) {
        setPeers(data.data || []);
      }
    } catch (err) {
      console.error("Could not fetch peers:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, searchQuery, roleFilter]);

  useEffect(() => {
    if (user.id) {
      fetchNetworkState();
    }
  }, [user.id, fetchNetworkState]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchPeers();
    }, 200);
    return () => clearTimeout(t);
  }, [fetchPeers]);

  useEffect(() => {
    return subscribeEvent("network-update", () => {
      fetchNetworkState();
      fetchPeers();
    });
  }, [subscribeEvent, fetchNetworkState, fetchPeers]);

  const handleToggleFollow = async (targetUserId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/follows/toggle?followerId=${user.id}&followingId=${targetUserId}`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFollowingIds((prev) => {
          const next = new Set(prev);
          if (data.data.following) next.add(targetUserId);
          else next.delete(targetUserId);
          return next;
        });
        showToast(data.message, "success");
      }
    } catch (err) {
      showToast("Could not update follow status.", "error");
    }
  };

  const handleConnect = async (targetUserId) => {
    try {
      const res = await fetch("http://localhost:8080/api/connections/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderId: user.id, receiverId: targetUserId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Connection request sent!", "success");
        fetchNetworkState();
      } else {
        showToast(data.message || "Failed to send request.", "error");
      }
    } catch (err) {
      showToast("Could not connect to backend server.", "error");
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/connections/cancel/${requestId}?userId=${user.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Connection request cancelled.", "info");
        fetchNetworkState();
      } else {
        showToast(data.message || "Failed to cancel request.", "error");
      }
    } catch (err) {
      showToast("Could not cancel request.", "error");
    }
  };

  const handleRespond = async (requestId, action) => {
    try {
      const res = await fetch("http://localhost:8080/api/connections/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, currentUserId: user.id, action }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, "success");
        fetchNetworkState();
      } else {
        showToast(data.message || "Failed to respond.", "error");
      }
    } catch (err) {
      showToast("Backend connection error.", "error");
    }
  };

  const handleRemoveConnection = async (peerId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/connections/remove?user1=${user.id}&user2=${peerId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Connection removed.", "info");
        fetchNetworkState();
      } else {
        showToast(data.message || "Could not remove connection.", "error");
      }
    } catch (err) {
      showToast("Backend connection error.", "error");
    }
  };

  const connectedSet = new Set(summary.connectedPeerIds || []);
  const pendingSentMap = summary.pendingSent || {};
  const pendingReceivedMap = summary.pendingReceived || {};

  const filteredPeers = peers.filter((p) => {
    if (roleFilter !== "ALL" && p.role !== roleFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.fullName?.toLowerCase().includes(q) ||
      p.company?.toLowerCase().includes(q) ||
      p.college?.toLowerCase().includes(q) ||
      p.skills?.toLowerCase().includes(q) ||
      p.branch?.toLowerCase().includes(q) ||
      p.headline?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-6 sm:p-10 text-white shadow-md relative overflow-hidden flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white backdrop-blur-md mb-3 border border-white/20">
              🏛️ {user.college || "Campus Directory"}
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              Connect With Your College Community
            </h1>
            <p className="text-sm sm:text-base text-blue-100 mt-2 font-medium">
              Search alumni mentors and peers by name, skills, company, or college.
            </p>
          </div>
          <div className="relative z-10 bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl px-5 py-3 text-center shrink-0">
            <span className="block text-2xl font-black">{summary.connectionsCount || 0}</span>
            <span className="text-[11px] font-semibold text-blue-100">Active Connections</span>
          </div>
        </div>

        {/* Received vs Sent Requests */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <PendingRequestsWidget currentUserId={user.id} onActionCompleted={fetchNetworkState} />

          {sentRequests.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs mb-5">
              <div className="pb-3 border-b border-slate-100 mb-4">
                <h3 className="text-sm font-extrabold text-slate-900">
                  📤 Sent Connection Requests ({sentRequests.length})
                </h3>
                <p className="text-[11px] text-slate-400">Requests awaiting response</p>
              </div>
              <div className="space-y-3">
                {sentRequests.map((req) => {
                  const rec = req.receiver || {};
                  return (
                    <div key={req.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                      <Link to={`/profile/${rec.id}`} className="flex items-center gap-2.5 min-w-0 group">
                        {rec.profilePicture ? (
                          <img src={rec.profilePicture} alt={rec.fullName} className="w-9 h-9 rounded-full object-cover border border-slate-200" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                            {rec.fullName ? rec.fullName.charAt(0).toUpperCase() : "U"}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">{rec.fullName}</p>
                          <p className="text-[11px] text-slate-500 truncate">{rec.college}</p>
                        </div>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleCancelRequest(req.id)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-xs font-bold text-slate-600 cursor-pointer shrink-0"
                      >
                        Cancel
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Filters & Search Row */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, skills, company, or college..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:border-blue-600 outline-none"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {["ALL", "ALUMNI", "STUDENT"].map((rf) => (
              <button
                key={rf}
                onClick={() => setRoleFilter(rf)}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  roleFilter === rf
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {rf === "ALL" ? "All Members" : rf === "ALUMNI" ? "💼 Alumni Only" : "🎓 Students Only"}
              </button>
            ))}
          </div>
        </div>

        {/* Peers Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 h-56 animate-pulse" />
            ))}
          </div>
        ) : filteredPeers.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-2">
            <span className="text-4xl block">🔍</span>
            <h3 className="font-bold text-slate-800 text-base">No peers match your search.</h3>
            <p className="text-xs text-slate-500">Try searching by another name, skill, company, or college.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredPeers.map((peer) => {
              const isConnected = connectedSet.has(peer.id);
              const sentReqId = pendingSentMap[peer.id] || pendingSentMap[String(peer.id)];
              const recvReqId = pendingReceivedMap[peer.id] || pendingReceivedMap[String(peer.id)];

              return (
                <div
                  key={peer.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between mb-4">
                      <Link to={`/profile/${peer.id}`}>
                        {peer.profilePicture ? (
                          <img
                            src={peer.profilePicture}
                            alt={peer.fullName}
                            className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-xs"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center shadow-xs">
                            {peer.fullName ? peer.fullName.charAt(0).toUpperCase() : "U"}
                          </div>
                        )}
                      </Link>

                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        peer.role === "ALUMNI"
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "bg-blue-50 text-blue-800 border border-blue-200"
                      }`}>
                        {peer.role === "ALUMNI" ? "💼 Alumni" : "🎓 Student"}
                      </span>
                    </div>

                    <Link to={`/profile/${peer.id}`} className="font-extrabold text-base text-slate-900 hover:text-blue-600 truncate block">
                      {peer.fullName}
                    </Link>

                    <p className="text-xs font-semibold text-blue-700 mt-0.5 truncate">
                      {peer.headline
                        ? peer.headline
                        : peer.role === "ALUMNI"
                        ? (peer.company ? `${peer.designation || "Role"} at ${peer.company}` : "Alumnus")
                        : (peer.branch ? `${peer.branch} Student` : "Student")}
                    </p>

                    <p className="text-[11px] text-slate-400 mt-1 truncate">🏛️ {peer.college}</p>

                    {peer.skills && (
                      <p className="text-[11px] text-indigo-700 font-medium mt-2 truncate">
                        🏷️ {peer.skills}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center gap-2">
                      {isConnected ? (
                        <button
                          type="button"
                          onClick={() => setConfirmRemovePeer(peer)}
                          className="flex-1 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-red-50 hover:text-red-700 border border-emerald-200 transition-all cursor-pointer"
                        >
                          ✓ Connected
                        </button>
                      ) : sentReqId ? (
                        <button
                          type="button"
                          onClick={() => handleCancelRequest(sentReqId)}
                          className="flex-1 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 hover:bg-red-50 hover:text-red-700 border border-amber-200 transition-all cursor-pointer"
                        >
                          ⏳ Pending (Cancel)
                        </button>
                      ) : recvReqId ? (
                        <button
                          type="button"
                          onClick={() => handleRespond(recvReqId, "ACCEPT")}
                          className="flex-1 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-all cursor-pointer"
                        >
                          ✓ Accept
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnect(peer.id)}
                          className="flex-1 py-2 rounded-xl text-xs font-bold bg-blue-900 hover:bg-blue-800 text-white shadow-xs transition-all cursor-pointer"
                        >
                          + Connect
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleFollow(peer.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          followingIds.has(peer.id)
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                        }`}
                      >
                        {followingIds.has(peer.id) ? "✓ Following" : "+ Follow"}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        to={`/profile/${peer.id}`}
                        className="py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs text-center"
                      >
                        👤 Profile
                      </Link>
                      <button
                        type="button"
                        onClick={() => navigate(`/messages?peerId=${peer.id}`)}
                        className="py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold text-xs transition-all cursor-pointer"
                      >
                        💬 Message
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <ConfirmModal
        isOpen={!!confirmRemovePeer}
        title="Remove Connection"
        message={`Are you sure you want to remove ${confirmRemovePeer?.fullName} from your connections?`}
        confirmLabel="Remove Connection"
        onConfirm={() => {
          const pid = confirmRemovePeer?.id;
          setConfirmRemovePeer(null);
          if (pid) handleRemoveConnection(pid);
        }}
        onCancel={() => setConfirmRemovePeer(null)}
      />
    </div>
  );
}

import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../common/ToastProvider";
import { useRealtime } from "../../context/RealtimeContext";

export default function CollegeSuggestionsWidget({ currentUserId, collegeName, limit = 5 }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { subscribeEvent } = useRealtime();
  const [suggestions, setSuggestions] = useState([]);
  const [summary, setSummary] = useState({ connectedPeerIds: [], pendingSent: {} });
  const [followingIds, setFollowingIds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const [sugRes, sumRes, folRes] = await Promise.all([
        fetch(`http://localhost:8080/api/profile/${currentUserId}/suggestions`),
        fetch(`http://localhost:8080/api/connections/summary/${currentUserId}`),
        fetch(`http://localhost:8080/api/follows/following-ids?userId=${currentUserId}`),
      ]);
      const sugData = await sugRes.json();
      const sumData = await sumRes.json();
      const folData = await folRes.json();
      if (sugRes.ok && sugData.success) setSuggestions(sugData.data || []);
      if (sumRes.ok && sumData.success) setSummary(sumData.data || {});
      if (folRes.ok && folData.success) setFollowingIds(new Set(folData.data || []));
    } catch (err) {
      console.error("Could not fetch suggestions:", err);
    } finally {
      setIsLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    return subscribeEvent("network-update", loadData);
  }, [subscribeEvent, loadData]);

  const handleToggleFollow = async (targetUserId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/follows/toggle?followerId=${currentUserId}&followingId=${targetUserId}`, {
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
    } catch (err) {}
  };

  const handleConnect = async (targetUserId) => {
    try {
      const res = await fetch("http://localhost:8080/api/connections/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderId: currentUserId, receiverId: targetUserId }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Connection request sent!", "success");
        loadData();
      } else {
        showToast(data.message || "Failed to send connection request.", "error");
      }
    } catch (err) {
      showToast("Could not connect to backend server.", "error");
    }
  };

  const connectedSet = new Set(summary.connectedPeerIds || []);
  const pendingSentMap = summary.pendingSent || {};
  const displayedList = limit ? suggestions.slice(0, limit) : suggestions;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">People You May Know</h3>
          <p className="text-[11px] text-slate-400">
            {collegeName ? `From ${collegeName}` : "From your institution"}
          </p>
        </div>
        <span className="text-xs">🤝</span>
      </div>

      {isLoading ? (
        <p className="text-xs text-slate-400 py-3 text-center">Finding college peers...</p>
      ) : displayedList.length === 0 ? (
        <div className="text-center py-4 text-xs text-slate-400">
          <p>No other registered members yet.</p>
          <p className="text-[11px] text-blue-600 mt-1">Invite batchmates to expand your network!</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {displayedList.map((peer) => {
            const isConnected = connectedSet.has(peer.id);
            const isSent = !!(pendingSentMap[peer.id] || pendingSentMap[String(peer.id)]);

            return (
              <div key={peer.id} className="flex items-center justify-between gap-2">
                <Link to={`/profile/${peer.id}`} className="flex items-center gap-2.5 min-w-0 group">
                  {peer.profilePicture ? (
                    <img
                      src={peer.profilePicture}
                      alt={peer.fullName}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                      {peer.fullName ? peer.fullName.charAt(0).toUpperCase() : "U"}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 group-hover:text-blue-600 truncate">
                      {peer.fullName}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {peer.role === "ALUMNI"
                        ? (peer.company ? `${peer.designation || "Alum"} @ ${peer.company}` : "Alumni")
                        : (peer.branch ? `${peer.branch} Student` : "Student")}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => navigate(`/messages?peerId=${peer.id}`)}
                    title="Message"
                    className="px-2 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                  >
                    💬
                  </button>
                  <button
                    onClick={() => handleToggleFollow(peer.id)}
                    title="Follow"
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                      followingIds.has(peer.id)
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700"
                    }`}
                  >
                    {followingIds.has(peer.id) ? "✓" : "Follow"}
                  </button>
                  <button
                    onClick={() => !isConnected && !isSent && handleConnect(peer.id)}
                    disabled={isConnected || isSent}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                      isConnected
                        ? "bg-emerald-50 text-emerald-700 cursor-default"
                        : isSent
                        ? "bg-slate-100 text-slate-400 cursor-default"
                        : "bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white"
                    }`}
                  >
                    {isConnected ? "Connected" : isSent ? "Pending" : "+ Connect"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

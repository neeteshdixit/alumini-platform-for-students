import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function CollegeSuggestionsWidget({ currentUserId, collegeName, limit = 5 }) {
  const navigate = useNavigate();
  const [suggestions, setSuggestions] = useState([]);
  const [connectedIds, setConnectedIds] = useState(new Set());
  const [followingIds, setFollowingIds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const res = await fetch(`http://localhost:8080/api/profile/${currentUserId}/suggestions`);
        const data = await res.json();
        if (res.ok && data.success) {
          setSuggestions(data.data || []);
        }
      } catch (err) {
        console.error("Could not fetch suggestions:", err);
      } finally {
        setIsLoading(false);
      }
    };

    const fetchFollowing = async () => {
      try {
        const res = await fetch(`http://localhost:8080/api/follows/following-ids?userId=${currentUserId}`);
        const data = await res.json();
        if (res.ok && data.success) {
          setFollowingIds(new Set(data.data || []));
        }
      } catch (err) {}
    };

    if (currentUserId) {
      fetchSuggestions();
      fetchFollowing();
    }
  }, [currentUserId]);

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
      }
    } catch (err) {}
  };

  const handleConnect = async (targetUserId) => {
    try {
      const res = await fetch("http://localhost:8080/api/connections/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId: currentUserId,
          receiverId: targetUserId,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setConnectedIds((prev) => new Set([...prev, targetUserId]));
      } else {
        alert(data.message || "Failed to send connection request.");
      }
    } catch (err) {
      alert("Could not connect to backend server.");
    }
  };

  const displayedList = limit ? suggestions.slice(0, limit) : suggestions;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">
            People You May Know
          </h3>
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
          <p>No other registered members from your college yet.</p>
          <p className="text-[11px] text-blue-600 mt-1">Invite batchmates to expand your network!</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {displayedList.map((peer) => {
            const isSent = connectedIds.has(peer.id);

            return (
              <div key={peer.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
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
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {peer.fullName}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {peer.role === "ALUMNI"
                        ? (peer.company ? `${peer.designation || "Alum"} @ ${peer.company}` : "Alumni")
                        : (peer.branch ? `${peer.branch} Student` : "Student")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => navigate(`/messages?peerId=${peer.id}`)}
                    title="1-min Intro Chat"
                    className="px-2 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                  >
                    💬
                  </button>
                  <button
                    onClick={() => handleToggleFollow(peer.id)}
                    title="Follow for post email alerts"
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                      followingIds.has(peer.id)
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700"
                    }`}
                  >
                    {followingIds.has(peer.id) ? "✓" : "+ Follow"}
                  </button>
                  <button
                    onClick={() => handleConnect(peer.id)}
                    disabled={isSent}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                      isSent
                        ? "bg-slate-100 text-slate-400 cursor-default"
                        : "bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200 shadow-2xs"
                    }`}
                  >
                    {isSent ? "Pending" : "+ Connect"}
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

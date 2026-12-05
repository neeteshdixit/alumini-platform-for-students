import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import PendingRequestsWidget from "../components/network/PendingRequestsWidget";

export default function Network() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");
  const [peers, setPeers] = useState([]);
  const [connectedIds, setConnectedIds] = useState(new Set());
  const [followingIds, setFollowingIds] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);

  const fetchPeers = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/profile/${user.id}/suggestions`);
      const data = await res.json();
      if (res.ok && data.success) {
        setPeers(data.data || []);
      }
    } catch (err) {
      console.error("Could not fetch peers:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFollowingIds = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/follows/following-ids?userId=${user.id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setFollowingIds(new Set(data.data || []));
      }
    } catch (err) {
      console.error("Could not fetch following list:", err);
    }
  };

  useEffect(() => {
    if (user.id) {
      fetchPeers();
      fetchFollowingIds();
    }
  }, [user.id]);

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
      }
    } catch (err) {
      alert("Could not connect to backend server.");
    }
  };

  const handleConnect = async (targetUserId) => {
    try {
      const res = await fetch("http://localhost:8080/api/connections/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId: user.id,
          receiverId: targetUserId,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setConnectedIds((prev) => new Set([...prev, targetUserId]));
      } else {
        alert(data.message || "Failed to send request.");
      }
    } catch (err) {
      alert("Could not connect to backend server.");
    }
  };

  const filteredPeers = peers.filter((p) => {
    const matchesSearch = p.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.branch?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = roleFilter === "ALL" || p.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-6 sm:p-10 text-white shadow-md relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white backdrop-blur-md mb-3 border border-white/20">
              🏛️ {user.college || "Campus Directory"}
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              Connect With Your College Community
            </h1>
            <p className="text-sm sm:text-base text-blue-100 mt-2 font-medium">
              Discover verified alumni mentors, find batchmates, and build a lasting network within your institution.
            </p>
          </div>
        </div>

        {/* Incoming Invitations (if any) */}
        <PendingRequestsWidget currentUserId={user.id} onActionCompleted={fetchPeers} />

        {/* Filters & Search Row */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, company, or branch..."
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
          <div className="text-center py-16 text-sm text-slate-400 bg-white rounded-2xl border border-slate-200">
            Scanning campus network...
          </div>
        ) : filteredPeers.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-2">
            <span className="text-4xl block">🔍</span>
            <h3 className="font-bold text-slate-800 text-base">No peers match your search.</h3>
            <p className="text-xs text-slate-500">Try adjusting your filters or search keywords.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredPeers.map((peer) => {
              const isSent = connectedIds.has(peer.id);

              return (
                <div
                  key={peer.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Peer Avatar & Role */}
                    <div className="flex items-start justify-between mb-4">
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

                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        peer.role === "ALUMNI"
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "bg-blue-50 text-blue-800 border border-blue-200"
                      }`}>
                        {peer.role === "ALUMNI" ? "💼 Alumni" : "🎓 Student"}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-base text-slate-900 truncate">
                      {peer.fullName}
                    </h3>
                    
                    <p className="text-xs font-semibold text-blue-700 mt-0.5 truncate">
                      {peer.role === "ALUMNI"
                        ? (peer.company ? `${peer.designation || "Role"} at ${peer.company}` : "Alumnus")
                        : (peer.branch ? `${peer.branch} Student` : "Student")}
                    </p>

                    <p className="text-[11px] text-slate-400 mt-1 truncate">
                      🏛️ {peer.college}
                    </p>

                    {peer.bio && (
                      <p className="text-xs text-slate-600 mt-3 line-clamp-2 italic bg-slate-50 p-2 rounded-xl">
                        "{peer.bio}"
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleConnect(peer.id)}
                        disabled={isSent}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isSent
                            ? "bg-slate-100 text-slate-400 cursor-default"
                            : "bg-blue-900 hover:bg-blue-800 text-white shadow-xs"
                        }`}
                      >
                        {isSent ? "✓ Sent" : "+ Connect"}
                      </button>
                      <button
                        onClick={() => handleToggleFollow(peer.id)}
                        title="Follow for post email alerts"
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          followingIds.has(peer.id)
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                        }`}
                      >
                        {followingIds.has(peer.id) ? "✓ Following" : "+ Follow"}
                      </button>
                    </div>
                    <button
                      onClick={() => navigate(`/messages?peerId=${peer.id}`)}
                      title="Chat with member (1-min intro window)"
                      className="w-full py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold text-xs transition-all cursor-pointer"
                    >
                      💬 Chat (1m Intro)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
}

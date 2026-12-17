import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../common/ToastProvider";
import { useRealtime } from "../../context/RealtimeContext";

export default function PendingRequestsWidget({ currentUserId, onActionCompleted }) {
  const { showToast } = useToast();
  const { subscribeEvent } = useRealtime();
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPending = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const res = await fetch(`http://localhost:8080/api/connections/pending/${currentUserId}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setRequests(data.data || []);
      }
    } catch (err) {
      console.error("Could not fetch pending requests:", err);
    } finally {
      setIsLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  useEffect(() => {
    return subscribeEvent("network-update", fetchPending);
  }, [subscribeEvent, fetchPending]);

  const handleRespond = async (requestId, action) => {
    try {
      const res = await fetch("http://localhost:8080/api/connections/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, currentUserId, action }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setRequests((prev) => prev.filter((r) => r.id !== requestId));
        showToast(data.message, "success");
        if (onActionCompleted) onActionCompleted();
      } else {
        showToast(data.message || "Failed to respond to request.", "error");
      }
    } catch (err) {
      showToast("Could not connect to backend server.", "error");
    }
  };

  if (!isLoading && requests.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-blue-200 p-5 shadow-xs mb-5 bg-gradient-to-b from-blue-50/50 to-white">
      <div className="flex items-center justify-between pb-3 border-b border-blue-100 mb-4">
        <div>
          <h3 className="text-sm font-extrabold text-blue-900 flex items-center gap-2">
            <span>📫</span>
            <span>Connection Invitations ({requests.length})</span>
          </h3>
          <p className="text-[11px] text-slate-500">People who want to connect with you</p>
        </div>
      </div>

      <div className="space-y-3">
        {requests.map((req) => {
          const sender = req.sender || {};
          return (
            <div key={req.id} className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
              <Link to={`/profile/${sender.id}`} className="flex items-center gap-2.5 group">
                {sender.profilePicture ? (
                  <img
                    src={sender.profilePicture}
                    alt={sender.fullName}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                    {sender.fullName ? sender.fullName.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">
                    {sender.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {sender.role === "ALUMNI"
                      ? (sender.company ? `${sender.designation || "Alum"} @ ${sender.company}` : "Alumni")
                      : `${sender.branch || "Student"} • ${sender.college}`}
                  </p>
                </div>
              </Link>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleRespond(req.id, "ACCEPT")}
                  className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition-all shadow-2xs cursor-pointer"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleRespond(req.id, "REJECT")}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs rounded-lg transition-all cursor-pointer"
                >
                  Decline
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

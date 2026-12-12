import React, { useState } from "react";
import { Link } from "react-router-dom";
import ConfirmModal from "../common/ConfirmModal";

export default function NetworkListModal({
  isOpen,
  title,
  users = [],
  isLoading = false,
  mode = "connections", // "connections" | "followers" | "following"
  isOwnProfile = false,
  onClose,
  onRemoveConnection,
  onUnfollow,
}) {
  const [confirmPeer, setConfirmPeer] = useState(null);

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
        <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
              <p className="text-xs text-slate-400">{users.length} {users.length === 1 ? "person" : "people"}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 text-lg cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="p-4 overflow-y-auto divide-y divide-slate-100 flex-1">
            {isLoading ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading list...</div>
            ) : users.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <span className="text-3xl block">👥</span>
                <p className="text-sm font-bold text-slate-700">No one here yet</p>
                <p className="text-xs text-slate-400">Explore your college network to connect and follow peers.</p>
              </div>
            ) : (
              users.map((u) => {
                const headline =
                  u.headline ||
                  (u.role === "ALUMNI"
                    ? `${u.designation || "Alumnus"} at ${u.company || u.college}`
                    : `${u.branch || "Student"} • ${u.college}`);

                return (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                    <Link
                      to={`/profile/${u.id}`}
                      onClick={onClose}
                      className="flex items-center gap-3 min-w-0 group flex-1"
                    >
                      {u.profilePicture ? (
                        <img
                          src={u.profilePicture}
                          alt={u.fullName}
                          className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shrink-0">
                          {u.fullName ? u.fullName.charAt(0).toUpperCase() : "U"}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 group-hover:text-blue-600 truncate">
                          {u.fullName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{headline}</p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/profile/${u.id}`}
                        onClick={onClose}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold"
                      >
                        View Profile
                      </Link>
                      {isOwnProfile && mode === "connections" && onRemoveConnection && (
                        <button
                          type="button"
                          onClick={() => setConfirmPeer(u)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 text-xs font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                      {isOwnProfile && mode === "following" && onUnfollow && (
                        <button
                          type="button"
                          onClick={() => onUnfollow(u.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-semibold cursor-pointer"
                        >
                          Unfollow
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={!!confirmPeer}
        title="Remove Connection"
        message={`Are you sure you want to remove ${confirmPeer?.fullName} from your connections?`}
        confirmLabel="Remove Connection"
        onConfirm={() => {
          const target = confirmPeer;
          setConfirmPeer(null);
          if (target && onRemoveConnection) onRemoveConnection(target.id);
        }}
        onCancel={() => setConfirmPeer(null)}
      />
    </>
  );
}

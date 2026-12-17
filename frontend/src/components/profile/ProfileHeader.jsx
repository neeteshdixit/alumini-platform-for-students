import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import BioModal from "./BioModal";
import ConfirmModal from "../common/ConfirmModal";

export default function ProfileHeader({
  user,
  isOwnProfile = true,
  connectionsCount = 0,
  followersCount = 0,
  followingCount = 0,
  postsCount = 0,
  connectionStatus = "SELF",
  isFollowing = false,
  onOpenNetworkList,
  onConnect,
  onCancelRequest,
  onRespondRequest,
  onRemoveConnection,
  onToggleFollow,
  onProfileUpdated,
}) {
  const navigate = useNavigate();
  const [isBioModalOpen, setIsBioModalOpen] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const displayBatch =
    user.batch || (user.batchStart && user.batchEnd ? `${user.batchStart} - ${user.batchEnd}` : null);
  const skillTags = (user.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {/* Cover Banner */}
        <div
          className="h-36 sm:h-48 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 relative bg-cover bg-center"
          style={user.coverImage ? { backgroundImage: `url(${user.coverImage})` } : undefined}
        >
          {!user.coverImage && (
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
          )}
          <div className="absolute top-4 right-4 flex items-center gap-2">
            {user.role === "ALUMNI" ? (
              user.alumniVerified ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/90 text-white backdrop-blur-md border border-emerald-400 shadow-xs">
                  ✓ Verified Alumnus
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/90 text-white backdrop-blur-md border border-amber-300 shadow-xs">
                  ⏳ Verification Pending Admin Review
                </span>
              )
            ) : user.role === "ADMIN" ? (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-600 text-white backdrop-blur-md border border-purple-400 shadow-xs">
                🛡️ Super Administrator
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white backdrop-blur-md border border-white/20">
                🎓 Enrolled Student
              </span>
            )}
          </div>
        </div>

        {/* Profile Details Container */}
        <div className="px-6 sm:px-8 pb-8 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-16 sm:-mt-20 mb-5 gap-4">
            <div className="relative">
              {user.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt={user.fullName}
                  className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl object-cover border-4 border-white shadow-md bg-white"
                />
              ) : (
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-blue-600 text-white text-4xl sm:text-5xl font-black flex items-center justify-center border-4 border-white shadow-md">
                  {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {isOwnProfile ? (
              <button
                type="button"
                onClick={() => setIsBioModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-300 transition-all shadow-xs cursor-pointer"
              >
                <span>✏️</span>
                <span>Edit Profile & Bio</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {connectionStatus === "NONE" && (
                  <button
                    type="button"
                    onClick={onConnect}
                    className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    + Connect
                  </button>
                )}
                {connectionStatus === "PENDING_SENT" && (
                  <button
                    type="button"
                    onClick={onCancelRequest}
                    className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-red-50 text-amber-800 hover:text-red-700 border border-amber-200 text-xs font-bold cursor-pointer"
                  >
                    ⏳ Pending (Cancel Request)
                  </button>
                )}
                {connectionStatus === "PENDING_RECEIVED" && (
                  <>
                    <button
                      type="button"
                      onClick={() => onRespondRequest && onRespondRequest("ACCEPT")}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                    >
                      ✓ Accept Request
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondRequest && onRespondRequest("REJECT")}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Decline
                    </button>
                  </>
                )}
                {connectionStatus === "ACCEPTED" && (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveOpen(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-red-50 text-emerald-700 hover:text-red-700 border border-emerald-200 text-xs font-bold cursor-pointer"
                  >
                    ✓ Connected (Remove)
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleFollow}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isFollowing
                      ? "bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-600 border border-slate-200"
                      : "bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                  }`}
                >
                  {isFollowing ? "✓ Following" : "+ Follow"}
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/messages?peerId=${user.id}`)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold cursor-pointer"
                >
                  💬 Message
                </button>
              </div>
            )}
          </div>

          {/* User Info */}
          <div className="space-y-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {user.fullName}
              </h1>
              <p className="text-sm sm:text-base font-semibold text-blue-700 mt-0.5">
                {user.headline
                  ? user.headline
                  : user.role === "ALUMNI"
                  ? `${user.designation || "Alumnus"} at ${user.company || user.college}`
                  : `${user.branch || "Student"} • ${user.college}`}
              </p>
            </div>

            {/* Clickable LinkedIn Metrics Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenNetworkList && onOpenNetworkList("connections")}
                className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold transition-colors cursor-pointer"
              >
                <span className="font-black">{connectionsCount}</span> Connections
              </button>
              <button
                type="button"
                onClick={() => onOpenNetworkList && onOpenNetworkList("followers")}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                <span className="font-black">{followersCount}</span> Followers
              </button>
              <button
                type="button"
                onClick={() => onOpenNetworkList && onOpenNetworkList("following")}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                <span className="font-black">{followingCount}</span> Following
              </button>
              <span className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs font-bold">
                <span className="font-black text-slate-900">{postsCount}</span> Posts
              </span>
            </div>

            {/* Institution Badge & Batch Duration */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium pt-1">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                🏛️ {user.college}
              </span>
              {user.rollNumber && (
                <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                  🆔 Roll: {user.rollNumber}
                </span>
              )}
              {displayBatch && (
                <span className="px-3 py-1 rounded-lg bg-blue-50 text-blue-800 font-bold border border-blue-200">
                  🎓 Batch: {displayBatch}
                </span>
              )}
            </div>

            {/* About / Bio */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">About / Bio</h3>
              {user.bio ? (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{user.bio}</p>
              ) : (
                <p className="text-xs italic text-slate-400">
                  {isOwnProfile
                    ? 'No bio added yet. Click "Edit Profile & Bio" to share your story.'
                    : "No bio provided yet."}
                </p>
              )}
            </div>

            {/* Education Details */}
            {(user.education || user.college) && (
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Education</h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {user.education || `${user.college}${user.branch ? ` — ${user.branch}` : ""}${displayBatch ? ` (${displayBatch})` : ""}`}
                </p>
              </div>
            )}

            {/* Skills */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Skills</h3>
              {skillTags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {skillTags.map((skill, idx) => (
                    <span
                      key={`${skill}-${idx}`}
                      className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-bold"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs italic text-slate-400">
                  {isOwnProfile ? "Add your top skills in Edit Profile & Bio." : "No skills listed yet."}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {isOwnProfile && (
        <BioModal
          user={user}
          isOpen={isBioModalOpen}
          onClose={() => setIsBioModalOpen(false)}
          onSave={(updatedUser) => {
            onProfileUpdated && onProfileUpdated(updatedUser);
          }}
        />
      )}

      <ConfirmModal
        isOpen={confirmRemoveOpen}
        title="Remove Connection"
        message={`Are you sure you want to remove ${user.fullName} from your connections?`}
        confirmLabel="Remove Connection"
        onConfirm={() => {
          setConfirmRemoveOpen(false);
          onRemoveConnection && onRemoveConnection();
        }}
        onCancel={() => setConfirmRemoveOpen(false)}
      />
    </>
  );
}

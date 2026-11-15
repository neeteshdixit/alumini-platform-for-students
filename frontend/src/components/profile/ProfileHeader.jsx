import React, { useState } from "react";
import BioModal from "./BioModal";

export default function ProfileHeader({ user, onProfileUpdated }) {
  const [isBioModalOpen, setIsBioModalOpen] = useState(false);

  const displayBatch = user.batch || (user.batchStart && user.batchEnd ? `${user.batchStart} - ${user.batchEnd}` : null);

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        
        {/* Cover Banner */}
        <div className="h-36 sm:h-48 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 relative">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
          <div className="absolute top-4 right-4 flex items-center gap-2">
            {user.role === "ALUMNI" ? (
              user.alumniVerified ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/90 text-white backdrop-blur-md border border-emerald-400 shadow-xs">
                  ✓ Verified Alumnus
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/90 text-white backdrop-blur-md border border-amber-300 shadow-xs animate-pulse">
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
          
          {/* Avatar & Action Button Row */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-16 sm:-mt-20 mb-6 gap-4">
            
            {/* Avatar */}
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

            {/* Edit Profile Button */}
            <button
              onClick={() => setIsBioModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-300 transition-all shadow-xs cursor-pointer"
            >
              <span>✏️</span>
              <span>Edit Profile & Bio</span>
            </button>
          </div>

          {/* User Info */}
          <div className="space-y-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {user.fullName}
              </h1>
              <p className="text-sm sm:text-base font-semibold text-blue-700 mt-0.5">
                {user.role === "ALUMNI"
                  ? `${user.designation || "Alumnus"} at ${user.company || "Company"}`
                  : `${user.branch || "Student"} • ${user.college}`}
              </p>
            </div>

            {/* Institution Badge & Batch Duration */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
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

            {/* LinkedIn-style Bio Section */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                About / Bio
              </h3>
              {user.bio ? (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {user.bio}
                </p>
              ) : (
                <p className="text-xs italic text-slate-400">
                  No bio added yet. Click "Edit Profile & Bio" to share your background, skills, and interests!
                </p>
              )}
            </div>

          </div>

        </div>
      </div>

      {/* Edit Bio Modal */}
      <BioModal
        user={user}
        isOpen={isBioModalOpen}
        onClose={() => setIsBioModalOpen(false)}
        onSave={(updatedUser) => {
          onProfileUpdated(updatedUser);
        }}
      />
    </>
  );
}

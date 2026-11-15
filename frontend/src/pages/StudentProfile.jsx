import React, { useState } from "react";
import AppNavbar from "../components/common/AppNavbar";
import ProfileHeader from "../components/profile/ProfileHeader";
import ExperienceSection from "../components/profile/ExperienceSection";
import CollegeSuggestionsWidget from "../components/network/CollegeSuggestionsWidget";

export default function StudentProfile() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("authUser") || "{}"));

  const handleProfileUpdated = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Profile Info & Experiences */}
          <div className="lg:col-span-8 space-y-6">
            <ProfileHeader
              user={user}
              onProfileUpdated={handleProfileUpdated}
            />

            <ExperienceSection userId={user.id} />
          </div>

          {/* Right Sidebar: Campus Suggestions & Quick Stats */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <h3 className="text-base font-extrabold text-slate-900 pb-3 border-b border-slate-100 flex items-center justify-between">
                <span>Academic Record</span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                  Verified
                </span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 uppercase font-bold block mb-0.5">Enrolled Institution</span>
                  <p className="font-semibold text-slate-800 text-sm">🏛️ {user.college}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-bold block mb-0.5">Branch / Specialization</span>
                  <p className="font-semibold text-slate-800 text-sm">{user.branch || "Computer Science"}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-bold block mb-0.5">College Roll Number</span>
                  <p className="font-semibold text-slate-800 text-sm">{user.rollNumber || "Not Provided"}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-bold block mb-0.5">Registered Email</span>
                  <p className="font-semibold text-slate-800 text-sm">{user.email}</p>
                </div>
              </div>
            </div>

            <CollegeSuggestionsWidget currentUserId={user.id} collegeName={user.college} limit={4} />
          </aside>

        </div>
      </main>
    </div>
  );
}

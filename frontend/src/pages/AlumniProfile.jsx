import React, { useState } from "react";
import AppNavbar from "../components/common/AppNavbar";
import ProfileHeader from "../components/profile/ProfileHeader";
import ExperienceSection from "../components/profile/ExperienceSection";
import CollegeSuggestionsWidget from "../components/network/CollegeSuggestionsWidget";

export default function AlumniProfile() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("authUser") || "{}"));

  const handleProfileUpdated = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-6">
            <ProfileHeader
              user={user}
              onProfileUpdated={handleProfileUpdated}
            />

            <ExperienceSection userId={user.id} />
          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Professional Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <h3 className="text-base font-extrabold text-slate-900 pb-3 border-b border-slate-100 flex items-center justify-between">
                <span>Alumni Credential</span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Mentor Eligible
                </span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 uppercase font-bold block mb-0.5">Alma Mater</span>
                  <p className="font-semibold text-slate-800 text-sm">🏛️ {user.college}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-bold block mb-0.5">Current Company</span>
                  <p className="font-semibold text-slate-800 text-sm">🏢 {user.company || "Not Specified"}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-bold block mb-0.5">Designation</span>
                  <p className="font-semibold text-slate-800 text-sm">💼 {user.designation || "Alumnus"}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-bold block mb-0.5">Graduating Batch</span>
                  <p className="font-semibold text-slate-800 text-sm">🎓 Class of {user.batch || "N/A"}</p>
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

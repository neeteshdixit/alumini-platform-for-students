import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { clearAuthSession, getRemainingSessionLabel } from "../../utils/authSession";

export default function AppNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");
  const sessionLeft = getRemainingSessionLabel();

  const handleLogout = async () => {
    try {
      if (user.id) {
        await fetch(`http://localhost:8080/api/auth/logout?userId=${user.id}`, { method: "POST" });
      }
    } catch (err) {}
    clearAuthSession();
    navigate("/login");
  };

  const profilePath = user.role === "ALUMNI" ? "/alumni/profile" : "/student/profile";

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo */}
        <div className="flex items-center gap-6">
          <Link to="/feed" className="flex items-center gap-2">
            <span className="text-2xl">🎓</span>
            <span className="text-xl font-black text-slate-900 tracking-tight">
              Alumni<span className="text-blue-600">Connect</span>
            </span>
          </Link>

          {/* College Tag */}
          {user.college && (
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60">
              🏛️ {user.college}
            </span>
          )}
        </div>

        {/* Center Nav Links */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/feed"
            className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              location.pathname === "/feed"
                ? "bg-blue-50 text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span>📰</span>
            <span className="hidden sm:inline">Feed</span>
          </Link>

          <Link
            to="/network"
            className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              location.pathname === "/network"
                ? "bg-blue-50 text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span>👥</span>
            <span className="hidden sm:inline">College Network</span>
          </Link>

          <Link
            to="/messages"
            className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              location.pathname === "/messages"
                ? "bg-blue-50 text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span>💬</span>
            <span className="hidden sm:inline">Messages</span>
          </Link>

          <Link
            to={profilePath}
            className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              location.pathname.includes("/profile")
                ? "bg-blue-50 text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span>👤</span>
            <span className="hidden sm:inline">My Profile</span>
          </Link>

          {/* Admin Exclusive Access */}
          {user.role === "ADMIN" && (
            <Link
              to="/admin"
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                location.pathname === "/admin"
                  ? "bg-purple-900 text-white shadow-xs"
                  : "bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200"
              }`}
            >
              <span>🛡️</span>
              <span>Admin Console</span>
            </Link>
          )}
        </nav>

        {/* Right User Bar & Logout */}
        <div className="flex items-center gap-3">
          {sessionLeft && sessionLeft !== "Expired" && (
            <span
              title="Remaining active session time (2-hour auto login)"
              className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
            >
              ⏱️ {sessionLeft}
            </span>
          )}
          <Link to={profilePath} className="flex items-center gap-2 group">
            {user.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user.fullName}
                className="w-9 h-9 rounded-full object-cover border border-blue-200"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            <div className="hidden lg:block text-left">
              <p className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors leading-tight">
                {user.fullName || "User"}
              </p>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {user.role}
              </span>
            </div>
          </Link>

          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
          >
            <span className="text-lg">🚪</span>
          </button>
        </div>

      </div>
    </header>
  );
}

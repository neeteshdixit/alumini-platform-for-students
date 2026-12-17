import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { clearAuthSession, getRemainingSessionLabel } from "../../utils/authSession";
import { useRealtime } from "../../context/RealtimeContext";

export default function AppNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");
  const sessionLeft = getRemainingSessionLabel();
  const { unreadNotifications, unreadMessages, setUnreadNotifications, subscribeEvent } = useRealtime();

  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState("ALL");
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [navSearch, setNavSearch] = useState("");
  const dropdownRef = useRef(null);

  const loadDropdownNotifications = async (category = notifFilter) => {
    if (!user?.id) return;
    setNotifLoading(true);
    try {
      const res = await fetch(
        `http://localhost:8080/api/notifications?userId=${user.id}&category=${category}&page=0&size=8`
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifications(data.data.notifications || []);
        if (typeof data.data.unreadCount === "number") {
          setUnreadNotifications(data.data.unreadCount);
        }
      }
    } catch (err) {
    } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    if (notifOpen) {
      loadDropdownNotifications(notifFilter);
    }
  }, [notifOpen, notifFilter]);

  useEffect(() => {
    const unsub = subscribeEvent("notification", () => {
      if (notifOpen) {
        loadDropdownNotifications(notifFilter);
      }
    });
    return unsub;
  }, [subscribeEvent, notifOpen, notifFilter]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = async (notif) => {
    if (!notif.read && user?.id) {
      try {
        const res = await fetch(`http://localhost:8080/api/notifications/${notif.id}/read?userId=${user.id}`, {
          method: "PUT",
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
          if (typeof data.data?.unreadCount === "number") {
            setUnreadNotifications(data.data.unreadCount);
          }
        }
      } catch (err) {}
    }
    setNotifOpen(false);
    if (notif.targetUrl) {
      navigate(notif.targetUrl);
    }
  };

  const handleMarkAllRead = async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`http://localhost:8080/api/notifications/read-all?userId=${user.id}`, {
        method: "PUT",
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnreadNotifications(0);
      }
    } catch (err) {}
  };

  const handleLogout = async () => {
    try {
      if (user.id) {
        await fetch(`http://localhost:8080/api/auth/logout?userId=${user.id}`, {
          method: "POST",
          credentials: "include",
        });
      }
    } catch (err) {}
    clearAuthSession();
    navigate("/login");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!navSearch.trim()) {
      navigate("/network");
    } else {
      navigate(`/network?q=${encodeURIComponent(navSearch.trim())}`);
    }
    setMobileMenuOpen(false);
  };

  const profilePath = user.role === "ALUMNI" ? "/alumni/profile" : "/student/profile";

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand + Search */}
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/feed" className="flex items-center gap-2 shrink-0">
            <span className="text-2xl">🎓</span>
            <span className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Alumni<span className="text-blue-600">Connect</span>
            </span>
          </Link>

          <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative w-56 lg:w-64">
            <span className="absolute left-3 text-xs text-slate-400">🔍</span>
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Search people, skills, company..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-blue-500 text-xs outline-none transition-all"
            />
          </form>
        </div>

        {/* Center Nav Links */}
        <nav className="hidden sm:flex items-center gap-1">
          <Link
            to="/feed"
            className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5 ${
              location.pathname === "/feed"
                ? "bg-blue-50 text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span>📰</span>
            <span className="hidden lg:inline">Feed</span>
          </Link>

          <Link
            to="/network"
            className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5 ${
              location.pathname === "/network"
                ? "bg-blue-50 text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span>👥</span>
            <span className="hidden lg:inline">Network</span>
          </Link>

          <Link
            to="/messages"
            className={`relative px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5 ${
              location.pathname === "/messages"
                ? "bg-blue-50 text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span>💬</span>
            <span className="hidden lg:inline">Messages</span>
            {unreadMessages > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-extrabold leading-none">
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            )}
          </Link>

          <Link
            to={profilePath}
            className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5 ${
              location.pathname.includes("/profile")
                ? "bg-blue-50 text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <span>👤</span>
            <span className="hidden lg:inline">Profile</span>
          </Link>

          {user.role === "ADMIN" && (
            <Link
              to="/admin"
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                location.pathname === "/admin"
                  ? "bg-purple-900 text-white shadow-xs"
                  : "bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200"
              }`}
            >
              <span>🛡️</span>
              <span className="hidden lg:inline">Admin</span>
            </Link>
          )}
        </nav>

        {/* Right Notification Bell, Profile & Logout */}
        <div className="flex items-center gap-2 sm:gap-3">
          {sessionLeft && sessionLeft !== "Expired" && (
            <span
              title="Remaining active session time"
              className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
            >
              ⏱️ {sessionLeft}
            </span>
          )}

          {/* Notification Bell + Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              title="Notifications"
              className={`relative p-2 rounded-xl transition-all cursor-pointer ${
                notifOpen || location.pathname.startsWith("/notifications")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">Notifications</h3>
                    <p className="text-[11px] text-slate-400">
                      {unreadNotifications > 0 ? `${unreadNotifications} unread` : "All caught up"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadNotifications > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                    <Link
                      to="/notifications/settings"
                      onClick={() => setNotifOpen(false)}
                      title="Notification settings"
                      className="text-slate-400 hover:text-slate-700 text-sm"
                    >
                      ⚙️
                    </Link>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1 bg-slate-50">
                  {[
                    { key: "ALL", label: "All" },
                    { key: "CONNECTIONS", label: "Connections" },
                    { key: "POSTS", label: "Posts" },
                    { key: "FOLLOWERS", label: "Followers" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setNotifFilter(tab.key)}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        notifFilter === tab.key
                          ? "bg-white text-blue-700 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Notification List */}
                <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                  {notifLoading ? (
                    <div className="p-6 text-center text-xs text-slate-400">Loading notifications...</div>
                  ) : notifications.length === 0 ? (
                    <div className="p-8 text-center space-y-1">
                      <span className="text-2xl block">🔔</span>
                      <p className="text-xs font-bold text-slate-700">No notifications yet</p>
                      <p className="text-[11px] text-slate-400">Interactions on your posts and network will appear here.</p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleMarkAsRead(n)}
                        className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                          !n.read ? "bg-blue-50/50" : "bg-white"
                        }`}
                      >
                        {n.sender?.profilePicture ? (
                          <img
                            src={n.sender.profilePicture}
                            alt={n.sender.fullName}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                            {n.sender?.fullName ? n.sender.fullName.charAt(0).toUpperCase() : "A"}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs leading-snug ${!n.read ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}>
                            {n.message}
                          </p>
                          {n.previewText && (
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-1 bg-slate-100 px-2 py-0.5 rounded">
                              {n.previewText}
                            </p>
                          )}
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {n.createdAt ? new Date(n.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}
                          </span>
                        </div>
                        {!n.read && <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />}
                      </button>
                    ))
                  )}
                </div>

                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-blue-700 hover:underline"
                  >
                    View All Notifications →
                  </Link>
                  <Link
                    to="/notifications/settings"
                    onClick={() => setNotifOpen(false)}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    Email Settings
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link to={profilePath} className="hidden sm:flex items-center gap-2 group">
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
          </Link>

          <Link
            to="/security"
            title="Security & Trusted Devices"
            className={`hidden sm:inline-flex p-2 rounded-xl transition-all ${
              location.pathname === "/security"
                ? "bg-blue-50 text-blue-700"
                : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
            }`}
          >
            <span className="text-base">🛡️</span>
          </Link>

          <button
            onClick={handleLogout}
            title="Sign Out (Keeps Trusted Device)"
            className="hidden sm:inline-flex p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
          >
            <span className="text-lg">🚪</span>
          </button>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="sm:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <form onSubmit={handleSearchSubmit} className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">🔍</span>
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Search people, skills, company..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-100 text-xs outline-none"
            />
          </form>
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <Link to="/feed" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-slate-50 text-slate-700">📰 Feed</Link>
            <Link to="/network" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-slate-50 text-slate-700">👥 Network</Link>
            <Link to="/messages" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-slate-50 text-slate-700">
              💬 Messages {unreadMessages > 0 ? `(${unreadMessages})` : ""}
            </Link>
            <Link to="/notifications" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-slate-50 text-slate-700">
              🔔 Alerts {unreadNotifications > 0 ? `(${unreadNotifications})` : ""}
            </Link>
            <Link to={profilePath} onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-slate-50 text-slate-700">👤 Profile</Link>
            <Link to="/security" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-slate-50 text-slate-700">🛡️ Devices</Link>
            <button onClick={handleLogout} className="p-2.5 rounded-xl bg-red-50 text-red-700 text-left cursor-pointer col-span-2">🚪 Sign Out</button>
          </div>
        </div>
      )}
    </header>
  );
}

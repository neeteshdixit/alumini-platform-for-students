import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import { useRealtime } from "../context/RealtimeContext";
import { useToast } from "../components/common/ToastProvider";

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setUnreadNotifications, subscribeEvent } = useRealtime();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");

  const [category, setCategory] = useState("ALL");
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const loadNotifications = useCallback(async (targetPage = 0, append = false) => {
    if (!user?.id) return;
    if (append) setIsLoadingMore(true);
    else setIsLoading(true);

    try {
      const res = await fetch(
        `http://localhost:8080/api/notifications?userId=${user.id}&category=${category}&page=${targetPage}&size=15`
      );
      const data = await res.json();
      if (res.ok && data.success) {
        const list = data.data.notifications || [];
        setNotifications((prev) => (append ? [...prev, ...list] : list));
        setPage(data.data.currentPage || 0);
        setHasMore(!!data.data.hasMore);
        if (typeof data.data.unreadCount === "number") {
          setUnreadNotifications(data.data.unreadCount);
        }
      }
    } catch (err) {
      showToast("Failed to load notifications.", "error");
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [user?.id, category, setUnreadNotifications, showToast]);

  useEffect(() => {
    loadNotifications(0, false);
  }, [loadNotifications]);

  useEffect(() => {
    return subscribeEvent("notification", () => {
      loadNotifications(0, false);
    });
  }, [subscribeEvent, loadNotifications]);

  const handleNotificationClick = async (notif) => {
    if (!notif.read) {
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
    if (notif.targetUrl) {
      navigate(notif.targetUrl);
    }
  };

  const handleMarkSingleRead = async (e, notifId) => {
    e.stopPropagation();
    try {
      const res = await fetch(`http://localhost:8080/api/notifications/${notifId}/read?userId=${user.id}`, {
        method: "PUT",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
        if (typeof data.data?.unreadCount === "number") {
          setUnreadNotifications(data.data.unreadCount);
        }
      }
    } catch (err) {}
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/notifications/read-all?userId=${user.id}`, {
        method: "PUT",
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnreadNotifications(0);
        showToast("All notifications marked as read.", "success");
      }
    } catch (err) {
      showToast("Failed to mark all read.", "error");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">🔔 Notifications</h1>
            <p className="text-xs text-slate-500 mt-1">
              Real-time alerts for connections, followers, likes, comments, and shared posts.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
            >
              ✓ Mark All Read
            </button>
            <Link
              to="/notifications/settings"
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              ⚙️ Settings
            </Link>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "ALL", label: "All Activity" },
            { key: "CONNECTIONS", label: "🤝 Connections" },
            { key: "POSTS", label: "📰 Posts & Reactions" },
            { key: "FOLLOWERS", label: "👥 Followers" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCategory(tab.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                category === tab.key
                  ? "bg-blue-900 text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden divide-y divide-slate-100">
          {isLoading ? (
            <div className="p-8 space-y-4 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-slate-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-slate-200 rounded w-2/3" />
                    <div className="h-2.5 bg-slate-100 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-14 text-center space-y-2">
              <span className="text-4xl block">📭</span>
              <h3 className="text-base font-bold text-slate-800">No notifications in this category</h3>
              <p className="text-xs text-slate-500">
                When someone connects with you, follows you, or interacts with your posts, it will show up here immediately.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleNotificationClick(n)}
                className={`p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer ${
                  !n.read ? "bg-blue-50/50" : "bg-white"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {n.sender?.profilePicture ? (
                    <img
                      src={n.sender.profilePicture}
                      alt={n.sender.fullName}
                      className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-base shrink-0">
                      {n.sender?.fullName ? n.sender.fullName.charAt(0).toUpperCase() : "A"}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className={`text-sm leading-snug ${!n.read ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}>
                      {n.message}
                    </p>
                    {n.previewText && (
                      <p className="text-xs text-slate-600 mt-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/70 line-clamp-2">
                        {n.previewText}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                      <span>{n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[10px]">
                        {n.category}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.read && (
                    <button
                      type="button"
                      onClick={(e) => handleMarkSingleRead(e, n.id)}
                      className="px-2.5 py-1 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-800 text-[11px] font-bold cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                  {!n.read && <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />}
                </div>
              </div>
            ))
          )}
        </div>

        {hasMore && (
          <div className="text-center">
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={() => loadNotifications(page + 1, true)}
              className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-xs cursor-pointer"
            >
              {isLoadingMore ? "Loading..." : "Load Older Notifications"}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

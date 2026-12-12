import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import { useToast } from "../components/common/ToastProvider";

const PREF_ITEMS = [
  {
    key: "emailConnectionRequest",
    title: "New Connection Requests",
    desc: "Receive an email when another student or alumnus sends you a connection request.",
  },
  {
    key: "emailConnectionAccepted",
    title: "Accepted Connection Requests",
    desc: "Receive an email when someone accepts your connection invitation.",
  },
  {
    key: "emailNewFollower",
    title: "New Followers",
    desc: "Receive an email when someone starts following your profile.",
  },
  {
    key: "emailPostLike",
    title: "Post Likes & Reactions",
    desc: "Receive an email when someone likes or reacts to one of your posts.",
  },
  {
    key: "emailPostComment",
    title: "Post Comments",
    desc: "Receive an email when someone comments on your post.",
  },
  {
    key: "emailPostShare",
    title: "Post Shares & Reposts",
    desc: "Receive an email when someone shares or reposts your update.",
  },
  {
    key: "emailNewPost",
    title: "New Posts from People You Follow",
    desc: "Receive an email whenever someone you follow publishes a new post.",
  },
];

export default function NotificationSettingsPage() {
  const { showToast } = useToast();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");
  const [prefs, setPrefs] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadPrefs = async () => {
      if (!user?.id) return;
      try {
        const res = await fetch(`http://localhost:8080/api/notifications/preferences?userId=${user.id}`);
        const data = await res.json();
        if (res.ok && data.success) {
          setPrefs(data.data || {});
        }
      } catch (err) {
        showToast("Failed to load notification settings.", "error");
      } finally {
        setIsLoading(false);
      }
    };
    loadPrefs();
  }, [user?.id, showToast]);

  const togglePref = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`http://localhost:8080/api/notifications/preferences?userId=${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPrefs(data.data);
        showToast("Email notification preferences saved!", "success");
      } else {
        showToast(data.message || "Could not save preferences.", "error");
      }
    } catch (err) {
      showToast("Backend connection failed.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">⚙️ Email Notification Settings</h1>
            <p className="text-xs text-slate-500 mt-1">
              Control which activity alerts are sent to <strong>{user.email}</strong>.
            </p>
          </div>
          <Link
            to="/notifications"
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
          >
            ← Back to Notifications
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading preferences...</div>
          ) : (
            PREF_ITEMS.map((item) => {
              const enabled = !!prefs[item.key];
              return (
                <div key={item.key} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => togglePref(item.key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                      enabled ? "bg-blue-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        enabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={isSaving || isLoading}
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-bold shadow-xs cursor-pointer"
          >
            {isSaving ? "Saving..." : "Save Preferences ✓"}
          </button>
        </div>
      </main>
    </div>
  );
}

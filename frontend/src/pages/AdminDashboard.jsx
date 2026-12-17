import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import AlumniReportsTab from "../components/admin/AlumniReportsTab";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalAlumni: 0,
    totalPosts: 0,
    totalConnections: 0,
    adminExists: true,
    adminEmail: user.email,
  });

  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [pendingAlumni, setPendingAlumni] = useState([]);
  const [pendingColleges, setPendingColleges] = useState([]);

  const [activeTab, setActiveTab] = useState("alumni"); // "alumni" | "colleges" | "users" | "posts" | "security"
  const [searchUser, setSearchUser] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Security Access Guard:
  useEffect(() => {
    if (!user || user.role !== "ADMIN") {
      alert("⚠️ Unauthorized: Only the designated Super Admin has access to this console.");
      navigate("/feed");
    }
  }, [user, navigate]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch Stats
      const statsRes = await fetch("http://localhost:8080/api/admin/stats");
      const statsData = await statsRes.json();
      if (statsRes.ok && statsData.success) {
        setStats(statsData.data);
      }

      // 2. Fetch All Users
      const usersRes = await fetch("http://localhost:8080/api/admin/users");
      const usersData = await usersRes.json();
      if (usersRes.ok && usersData.success) {
        setUsers(usersData.data || []);
      }

      // 3. Fetch All Posts
      const postsRes = await fetch("http://localhost:8080/api/posts/feed");
      const postsData = await postsRes.json();
      if (postsRes.ok && postsData.success) {
        setPosts(postsData.data || []);
      }

      // 4. Fetch Pending Alumni Verifications
      const alumniRes = await fetch("http://localhost:8080/api/admin/alumni/pending");
      const alumniData = await alumniRes.json();
      if (alumniRes.ok && alumniData.success) {
        setPendingAlumni(alumniData.data || []);
      }

      // 5. Fetch Pending College Requests
      const collegeRes = await fetch("http://localhost:8080/api/admin/colleges/pending");
      const collegeData = await collegeRes.json();
      if (collegeRes.ok && collegeData.success) {
        setPendingColleges(collegeData.data || []);
      }
    } catch (err) {
      console.error("Admin data load error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user.role === "ADMIN") {
      loadData();
    }
  }, [user.role]);

  // Alumni Verification Actions:
  const handleApproveAlumni = async (targetUserId, name) => {
    try {
      const res = await fetch(`http://localhost:8080/api/admin/alumni/${targetUserId}/approve`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`✓ Verified Alumnus badge awarded to ${name}!`);
        setPendingAlumni(pendingAlumni.filter((a) => a.id !== targetUserId));
      } else {
        alert(data.message || "Failed to approve alumnus.");
      }
    } catch (err) {
      alert("Backend connection failed.");
    }
  };

  const handleRejectAlumni = async (targetUserId) => {
    if (!window.confirm("Decline this user's alumni status request?")) return;
    try {
      const res = await fetch(`http://localhost:8080/api/admin/alumni/${targetUserId}/reject`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert("Alumni status declined.");
        setPendingAlumni(pendingAlumni.filter((a) => a.id !== targetUserId));
      }
    } catch (err) {
      alert("Backend connection failed.");
    }
  };

  // College Approval Actions:
  const handleApproveCollege = async (requestId, collegeName) => {
    try {
      const res = await fetch(`http://localhost:8080/api/admin/colleges/${requestId}/approve`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`✓ College "${collegeName}" approved and added to active directory!`);
        setPendingColleges(pendingColleges.filter((c) => c.id !== requestId));
      } else {
        alert(data.message || "Failed to approve college.");
      }
    } catch (err) {
      alert("Backend connection failed.");
    }
  };

  const handleRejectCollege = async (requestId) => {
    if (!window.confirm("Decline this college addition request?")) return;
    try {
      const res = await fetch(`http://localhost:8080/api/admin/colleges/${requestId}/reject`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert("College request declined.");
        setPendingColleges(pendingColleges.filter((c) => c.id !== requestId));
      }
    } catch (err) {
      alert("Backend connection failed.");
    }
  };

  // Delete User
  const handleDeleteUser = async (targetUserId, targetName) => {
    if (!window.confirm(`Are you sure you want to PERMANENTLY delete user "${targetName}"? This will remove all their posts, connections, and records.`)) {
      return;
    }

    try {
      const res = await fetch(`http://localhost:8080/api/admin/users/${targetUserId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert("✓ User removed successfully.");
        setUsers(users.filter((u) => u.id !== targetUserId));
        setStats((prev) => ({ ...prev, totalUsers: prev.totalUsers - 1 }));
      } else {
        alert(data.message || "Failed to delete user.");
      }
    } catch (err) {
      alert("Could not connect to backend server.");
    }
  };

  // Delete Inappropriate Post
  const handleDeletePost = async (postId) => {
    if (!window.confirm("Are you sure you want to remove this post from the campus feed?")) {
      return;
    }

    try {
      const res = await fetch(`http://localhost:8080/api/admin/posts/${postId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert("✓ Post removed by Super Admin.");
        setPosts(posts.filter((p) => p.id !== postId));
        setStats((prev) => ({ ...prev, totalPosts: prev.totalPosts - 1 }));
      } else {
        alert(data.message || "Failed to delete post.");
      }
    } catch (err) {
      alert("Could not connect to backend server.");
    }
  };

  const filteredUsers = users.filter((u) =>
    u.fullName?.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.college?.toLowerCase().includes(searchUser.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <AppNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Top Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 border border-purple-500/20 shadow-xl">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-purple-500/20 text-purple-300 border border-purple-500/30">
                🛡️ SUPER ADMINISTRATOR CONSOLE
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                🔒 System Locked (1 Admin Cap)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Platform Governance & Approval Portal
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Logged in as Super Admin: <span className="text-purple-300 font-mono font-bold">{user.email}</span>
            </p>
          </div>

          <button
            onClick={loadData}
            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer self-start md:self-auto"
          >
            🔄 Refresh Metrics
          </button>
        </div>

        {/* 5 KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/60 shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-400 block mb-1">Total Users</span>
            <span className="text-2xl sm:text-3xl font-black text-white">{stats.totalUsers}</span>
            <span className="text-[11px] text-blue-400 block mt-1">Registered Accounts</span>
          </div>

          <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/60 shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-400 block mb-1">Students</span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-400">{stats.totalStudents}</span>
            <span className="text-[11px] text-slate-400 block mt-1">Active Scholars</span>
          </div>

          <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/60 shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-400 block mb-1">Alumni Mentors</span>
            <span className="text-2xl sm:text-3xl font-black text-amber-400">{stats.totalAlumni}</span>
            <span className="text-[11px] text-amber-300 block mt-1">
              Pending Approval: {pendingAlumni.length}
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/60 shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-400 block mb-1">Feed Posts</span>
            <span className="text-2xl sm:text-3xl font-black text-indigo-400">{stats.totalPosts}</span>
            <span className="text-[11px] text-slate-400 block mt-1">Published Content</span>
          </div>

          <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/60 shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-400 block mb-1">College Requests</span>
            <span className="text-2xl sm:text-3xl font-black text-purple-400">{pendingColleges.length}</span>
            <span className="text-[11px] text-purple-300 block mt-1">Pending Approval</span>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("alumni")}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "alumni"
                ? "bg-amber-600 text-white shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <span>🎓</span>
            <span>Alumni Verification Queue ({pendingAlumni.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("colleges")}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "colleges"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <span>🏛️</span>
            <span>College Addition Requests ({pendingColleges.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("users")}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "users"
                ? "bg-purple-600 text-white shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <span>👥</span>
            <span>All Users ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("posts")}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "posts"
                ? "bg-purple-600 text-white shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <span>📢</span>
            <span>Post Moderation ({posts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("reports")}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "reports"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <span>📊</span>
            <span>Alumni Reports</span>
          </button>

          <button
            onClick={() => setActiveTab("security")}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "security"
                ? "bg-purple-600 text-white shadow-xs"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <span>🔒</span>
            <span>Single-Admin Policy</span>
          </button>
        </div>

        {/* ========================================================
            TAB 1: ALUMNI VERIFICATION QUEUE
            ======================================================== */}
        {activeTab === "alumni" && (
          <div className="bg-slate-800/90 rounded-2xl border border-slate-700/80 p-6 shadow-md space-y-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>🎓</span>
                <span>Pending Alumni Degree Verifications</span>
              </h3>
              <p className="text-xs text-slate-400">
                Only the Super Admin can verify alumni. Check their batch duration, company, and proof document before approving.
              </p>
            </div>

            {pendingAlumni.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/60 rounded-xl border border-slate-700/60 text-slate-400 text-xs">
                🎉 All alumni registrations have been reviewed! No pending verifications.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingAlumni.map((alum) => (
                  <div
                    key={alum.id}
                    className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      {alum.profilePicture ? (
                        <img src={alum.profilePicture} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-amber-600 text-white font-bold flex items-center justify-center text-lg shrink-0">
                          {alum.fullName?.charAt(0)}
                        </div>
                      )}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-sm text-white">{alum.fullName}</h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            ⏳ Verification Pending
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          🏛️ {alum.college} • <span className="text-amber-400 font-bold">Class of {alum.batch || "N/A"}</span>
                        </p>
                        <p className="text-xs text-slate-400">
                          🏢 Role: <span className="text-slate-200">{alum.designation || "Alumnus"}</span> at <span className="text-slate-200">{alum.company || "Company"}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          ✉️ {alum.email}
                        </p>

                        {/* Proof document link */}
                        {alum.verificationDocumentUrl ? (
                          <div className="pt-1">
                            <a
                              href={alum.verificationDocumentUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 border border-indigo-500/30 text-xs font-bold transition-all"
                            >
                              <span>📄 Inspect Degree Proof / Marksheet</span>
                              <span>↗</span>
                            </a>
                          </div>
                        ) : (
                          <span className="text-[11px] italic text-slate-500 block">No verification document uploaded.</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                      <button
                        onClick={() => handleApproveAlumni(alum.id, alum.fullName)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1"
                      >
                        <span>✓</span>
                        <span>Approve Verified Alumnus</span>
                      </button>
                      <button
                        onClick={() => handleRejectAlumni(alum.id)}
                        className="px-3 py-2 bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 2: COLLEGE ADDITION REQUESTS
            ======================================================== */}
        {activeTab === "colleges" && (
          <div className="bg-slate-800/90 rounded-2xl border border-slate-700/80 p-6 shadow-md space-y-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>🏛️</span>
                <span>Moderated College Addition Queue</span>
              </h3>
              <p className="text-xs text-slate-400">
                Students and alumni who couldn't find their institution requested these colleges. Approving them adds them to the platform directory immediately.
              </p>
            </div>

            {pendingColleges.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/60 rounded-xl border border-slate-700/60 text-slate-400 text-xs">
                ✓ No pending college requests. All campus submissions are up to date!
              </div>
            ) : (
              <div className="space-y-3">
                {pendingColleges.map((col) => (
                  <div
                    key={col.id}
                    className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-extrabold text-sm text-white">{col.collegeName}</h4>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          {col.state || "India"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Requested by: <span className="text-slate-200">{col.requesterName || "Prospective User"}</span> ({col.requesterEmail || "No Email"})
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleApproveCollege(col.id, col.collegeName)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1"
                      >
                        <span>✓</span>
                        <span>Approve & Add to Directory</span>
                      </button>
                      <button
                        onClick={() => handleRejectCollege(col.id)}
                        className="px-3 py-2 bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 3: USER MANAGEMENT
            ======================================================== */}
        {activeTab === "users" && (
          <div className="bg-slate-800/90 rounded-2xl border border-slate-700/80 p-6 shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-white">Registered Platform Members</h3>
                <p className="text-xs text-slate-400">Full CRUD control over student and alumni accounts.</p>
              </div>

              <input
                type="text"
                placeholder="Search by name, email, college..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                className="w-full sm:w-72 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 outline-none focus:border-purple-500"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 uppercase font-semibold">
                    <th className="py-3 px-3">ID</th>
                    <th className="py-3 px-3">User</th>
                    <th className="py-3 px-3">Role & Status</th>
                    <th className="py-3 px-3">College & Batch</th>
                    <th className="py-3 px-3 text-right">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-700/30 transition-colors">
                      <td className="py-3 px-3 font-mono text-slate-400">#{u.id}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          {u.profilePicture ? (
                            <img src={u.profilePicture} alt="" className="w-8 h-8 rounded-full object-cover" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                              {u.fullName?.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-white">{u.fullName}</p>
                            <p className="text-[11px] text-slate-400 font-mono">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            u.role === "ADMIN"
                              ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                              : u.role === "ALUMNI"
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                          }`}>
                            {u.role}
                          </span>
                          {u.role === "ALUMNI" && (
                            u.alumniVerified ? (
                              <span className="text-[10px] text-emerald-400 font-bold">✓ Verified</span>
                            ) : (
                              <span className="text-[10px] text-amber-400 font-semibold">⏳ Unverified</span>
                            )
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-300">
                        {u.college || "General"}
                        {u.batch ? <span className="block text-[11px] text-blue-400 font-medium">Batch: {u.batch}</span> : ""}
                        {u.company ? <span className="block text-[11px] text-slate-500">🏢 {u.company}</span> : ""}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {u.role === "ADMIN" ? (
                          <span className="text-[11px] text-purple-400 font-bold">Protected</span>
                        ) : (
                          <button
                            onClick={() => handleDeleteUser(u.id, u.fullName)}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-semibold text-[11px] border border-rose-500/30 transition-all cursor-pointer"
                          >
                            🗑️ Delete Account
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 4: POST MODERATION
            ======================================================== */}
        {activeTab === "posts" && (
          <div className="bg-slate-800/90 rounded-2xl border border-slate-700/80 p-6 shadow-md space-y-4">
            <div>
              <h3 className="text-base font-bold text-white">Campus Feed Moderation</h3>
              <p className="text-xs text-slate-400">Review and delete spam, hate speech, or inappropriate posts.</p>
            </div>

            <div className="space-y-3">
              {posts.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No posts in feed.</p>
              ) : (
                posts.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl bg-slate-900 border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-white">{p.author?.fullName}</span>
                        <span className="text-slate-400">• {p.author?.college}</span>
                        <span className="text-[10px] text-slate-500">Post #{p.id}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                        {p.content}
                      </p>
                      {p.mediaUrl && (
                        <span className="inline-block text-[11px] text-indigo-400 font-mono">
                          📎 Attached Photo: {p.mediaUrl}
                        </span>
                      )}
                      <div className="flex gap-3 text-[10px] text-slate-500 pt-1">
                        <span>❤️ {p.likesCount} Likes</span>
                        <span>💬 {p.commentsCount} Comments</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeletePost(p.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold border border-rose-500/30 transition-all shrink-0 cursor-pointer self-end sm:self-center"
                    >
                      🗑️ Delete Post
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 5: ALUMNI REPORTS & ADVANCED FILTERING
            ======================================================== */}
        {activeTab === "reports" && <AlumniReportsTab adminUser={user} />}

        {/* ========================================================
            TAB 6: SINGLE-ADMIN ARCHITECTURE LOCK
            ======================================================== */}
        {activeTab === "security" && (
          <div className="bg-slate-800/90 rounded-2xl border border-slate-700/80 p-6 shadow-md space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>🔒</span>
              <span>Zero-Trust Single-Admin Security Guarantee</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
                <span className="font-bold text-purple-300 block">Rule: Only ONE Super Admin Allowed</span>
                <p className="text-slate-400 leading-relaxed">
                  Platform architecture me check laga hua hai: Jaise hi pehla Super Admin account register hota hai,
                  backend database me <code className="text-purple-400">userRepository.existsByRole("ADMIN")</code> lock ho jata hai.
                  Koi bhi naya user chahe backend API par direct POST kare ya script chalaye, server strictly reject kar deta hai.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
                <span className="font-bold text-purple-300 block">Admin Privileges</span>
                <ul className="list-disc list-inside text-slate-400 space-y-1">
                  <li>Full user database oversight and deletion power</li>
                  <li>Alumni verification approval & degree document review</li>
                  <li>Moderated college addition approval workflow</li>
                  <li>Campus-wide content and post moderation</li>
                  <li>Immunity from account deletion</li>
                </ul>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

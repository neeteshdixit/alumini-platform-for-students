import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import CreatePostCard from "../components/feed/CreatePostCard";
import PostCard from "../components/feed/PostCard";
import CollegeSuggestionsWidget from "../components/network/CollegeSuggestionsWidget";
import PendingRequestsWidget from "../components/network/PendingRequestsWidget";

export default function Feed() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("authUser") || "{}"));
  const [posts, setPosts] = useState([]);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);

  const fetchFeed = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/posts/feed?userId=${user.id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setPosts(data.data || []);
      }
    } catch (err) {
      console.error("Could not fetch feed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFollowingIds = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/follows/following-ids?userId=${user.id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setFollowingIds(new Set(data.data || []));
      }
    } catch (err) {
      console.error("Could not fetch following list:", err);
    }
  };

  useEffect(() => {
    if (user.id) {
      fetchFeed();
      fetchFollowingIds();
    }
  }, [user.id]);

  const handleToggleFollow = async (targetUserId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/follows/toggle?followerId=${user.id}&followingId=${targetUserId}`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFollowingIds((prev) => {
          const next = new Set(prev);
          if (data.data.following) next.add(targetUserId);
          else next.delete(targetUserId);
          return next;
        });
      }
    } catch (err) {
      console.error("Could not toggle follow:", err);
    }
  };

  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts]);
  };

  const profilePath = user.role === "ALUMNI" ? "/alumni/profile" : "/student/profile";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Mini Profile Widget */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="h-20 bg-gradient-to-r from-blue-900 to-indigo-800" />
              <div className="p-4 pt-0 text-center relative -mt-10">
                {user.profilePicture ? (
                  <img
                    src={user.profilePicture}
                    alt={user.fullName}
                    className="w-20 h-20 rounded-2xl object-cover mx-auto border-4 border-white shadow-md bg-white"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-blue-600 text-white font-black text-2xl flex items-center justify-center mx-auto border-4 border-white shadow-md">
                    {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
                
                <h3 className="font-extrabold text-base text-slate-900 mt-2.5">
                  {user.fullName}
                </h3>
                <p className="text-xs font-semibold text-blue-700 mt-0.5">
                  {user.role === "ALUMNI" ? (user.designation ? `${user.designation} at ${user.company}` : "Alumnus") : `${user.branch || "Student"}`}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  🏛️ {user.college}
                </p>

                {user.bio && (
                  <p className="text-xs text-slate-600 mt-3 line-clamp-3 text-left bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    "{user.bio}"
                  </p>
                )}

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <Link
                    to={profilePath}
                    className="block w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs rounded-xl transition-all"
                  >
                    View Full Profile →
                  </Link>
                </div>
              </div>
            </div>

            {/* Quick Links Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs text-xs space-y-2">
              <span className="font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Quick Shortcuts
              </span>
              <Link to="/network" className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 font-semibold text-slate-700">
                <span className="flex items-center gap-2"><span>👥</span> College Network</span>
                <span className="text-slate-400">→</span>
              </Link>
              <Link to={profilePath} className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 font-semibold text-slate-700">
                <span className="flex items-center gap-2"><span>💼</span> Experience & Bio</span>
                <span className="text-slate-400">→</span>
              </Link>
            </div>
          </aside>

          {/* Middle Column: Create Post & Feed Stream */}
          <section className="lg:col-span-6 space-y-5">
            {/* Create Post */}
            <CreatePostCard user={user} onPostCreated={handlePostCreated} />

            {/* Posts List */}
            {isLoading ? (
              <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-400 shadow-xs">
                Loading campus updates...
              </div>
            ) : posts.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center shadow-xs space-y-3">
                <span className="text-4xl block">📢</span>
                <h3 className="font-bold text-slate-800 text-base">The feed is waiting for its first post!</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Be the first to share an internship win, project launch, or ask a question to your college alumni.
                </p>
              </div>
            ) : (
              posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={user.id}
                  isFollowing={followingIds.has(post.author?.id)}
                  onToggleFollow={handleToggleFollow}
                  onRepostCreated={handlePostCreated}
                />
              ))
            )}
          </section>

          {/* Right Column: Suggestions & Invitations */}
          <aside className="lg:col-span-3 space-y-5">
            <PendingRequestsWidget currentUserId={user.id} />
            <CollegeSuggestionsWidget currentUserId={user.id} collegeName={user.college} limit={5} />
          </aside>

        </div>
      </main>
    </div>
  );
}

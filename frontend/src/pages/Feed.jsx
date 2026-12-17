import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import CreatePostCard from "../components/feed/CreatePostCard";
import PostCard from "../components/feed/PostCard";
import CollegeSuggestionsWidget from "../components/network/CollegeSuggestionsWidget";
import PendingRequestsWidget from "../components/network/PendingRequestsWidget";
import { useRealtime } from "../context/RealtimeContext";
import { useToast } from "../components/common/ToastProvider";

export default function Feed() {
  const { showToast } = useToast();
  const { subscribeEvent } = useRealtime();
  const [user] = useState(() => JSON.parse(localStorage.getItem("authUser") || "{}"));
  const [posts, setPosts] = useState([]);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [networkCounts, setNetworkCounts] = useState({ connectionsCount: 0, followersCount: 0, followingCount: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const sentinelRef = useRef(null);

  const fetchFeedPage = useCallback(async (targetPage = 0, append = false) => {
    if (!user?.id) return;
    if (append) setIsLoadingMore(true);
    try {
      const res = await fetch(`http://localhost:8080/api/posts/feed/paged?userId=${user.id}&page=${targetPage}&size=8`);
      const data = await res.json();
      if (res.ok && data.success) {
        const incoming = data.data.posts || [];
        setPosts((prev) => {
          if (!append) return incoming;
          const existingIds = new Set(prev.map((p) => p.id));
          return [...prev, ...incoming.filter((p) => !existingIds.has(p.id))];
        });
        setPage(data.data.currentPage || 0);
        setHasMore(!!data.data.hasMore);
      }
    } catch (err) {
      console.error("Could not fetch feed:", err);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [user?.id]);

  const fetchFollowingIds = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`http://localhost:8080/api/follows/following-ids?userId=${user.id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setFollowingIds(new Set(data.data || []));
      }
    } catch (err) {}
  }, [user?.id]);

  const fetchNetworkCounts = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`http://localhost:8080/api/follows/counts/${user.id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setNetworkCounts(data.data);
      }
    } catch (err) {}
  }, [user?.id]);

  useEffect(() => {
    if (user.id) {
      fetchFeedPage(0, false);
      fetchFollowingIds();
      fetchNetworkCounts();
    }
  }, [user.id, fetchFeedPage, fetchFollowingIds, fetchNetworkCounts]);

  // Real-time feed & network updates via SSE
  useEffect(() => {
    const unsubFeed = subscribeEvent("feed-update", (evt) => {
      if (evt.action === "NEW_POST" && evt.post) {
        setPosts((prev) => {
          if (prev.some((p) => p.id === evt.post.id)) return prev;
          return [evt.post, ...prev];
        });
      } else if (evt.action === "POST_UPDATED" && evt.post) {
        setPosts((prev) => prev.map((p) => (p.id === evt.post.id ? evt.post : p)));
      } else if (evt.action === "POST_DELETED" && evt.postId) {
        setPosts((prev) => prev.filter((p) => p.id !== evt.postId));
      } else if (evt.action === "POST_LIKED" && evt.postId) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === evt.postId
              ? {
                  ...p,
                  likesCount: evt.likesCount,
                  likedByCurrentUser: evt.actorId === user.id ? evt.likedNow : p.likedByCurrentUser,
                }
              : p
          )
        );
      } else if (evt.action === "POST_COMMENTED" && evt.postId) {
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== evt.postId) return p;
            const existing = p.comments || [];
            const already = evt.comment && existing.some((c) => c.id === evt.comment.id);
            return {
              ...p,
              commentsCount: evt.commentsCount,
              comments: already || !evt.comment ? existing : [...existing, evt.comment],
            };
          })
        );
      } else if (evt.action === "POST_SHARED" && evt.postId) {
        setPosts((prev) =>
          prev.map((p) => (p.id === evt.postId ? { ...p, sharesCount: evt.sharesCount } : p))
        );
      }
    });

    const unsubNet = subscribeEvent("network-update", () => {
      fetchNetworkCounts();
      fetchFollowingIds();
    });

    return () => {
      unsubFeed();
      unsubNet();
    };
  }, [subscribeEvent, user.id, fetchNetworkCounts, fetchFollowingIds]);

  // Infinite scroll sentinel observer
  useEffect(() => {
    if (!hasMore || isLoadingMore) return;
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchFeedPage(page + 1, true);
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, page, fetchFeedPage]);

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
        fetchNetworkCounts();
        showToast(data.message, "success");
      }
    } catch (err) {
      showToast("Could not update follow status.", "error");
    }
  };

  const handlePostCreated = (newPost) => {
    setPosts((prev) => (prev.some((p) => p.id === newPost.id) ? prev : [newPost, ...prev]));
  };

  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) => prev.map((p) => (p.id === updatedPost.id ? updatedPost : p)));
  };

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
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
              <div
                className="h-20 bg-gradient-to-r from-blue-900 to-indigo-800 bg-cover bg-center"
                style={user.coverImage ? { backgroundImage: `url(${user.coverImage})` } : undefined}
              />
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
                  {user.headline
                    ? user.headline
                    : user.role === "ALUMNI"
                    ? (user.designation ? `${user.designation} at ${user.company}` : "Alumnus")
                    : `${user.branch || "Student"}`}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">🏛️ {user.college}</p>

                <div className="grid grid-cols-3 gap-1 mt-4 pt-3 border-t border-slate-100 text-center">
                  <Link to={profilePath} className="p-1.5 rounded-lg hover:bg-slate-50">
                    <span className="block text-sm font-black text-slate-900">{networkCounts.connectionsCount}</span>
                    <span className="text-[10px] font-semibold text-slate-400">Connections</span>
                  </Link>
                  <Link to={profilePath} className="p-1.5 rounded-lg hover:bg-slate-50">
                    <span className="block text-sm font-black text-slate-900">{networkCounts.followersCount}</span>
                    <span className="text-[10px] font-semibold text-slate-400">Followers</span>
                  </Link>
                  <Link to={profilePath} className="p-1.5 rounded-lg hover:bg-slate-50">
                    <span className="block text-sm font-black text-slate-900">{networkCounts.followingCount}</span>
                    <span className="text-[10px] font-semibold text-slate-400">Following</span>
                  </Link>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100">
                  <Link
                    to={profilePath}
                    className="block w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs rounded-xl transition-all"
                  >
                    View Full Profile →
                  </Link>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs text-xs space-y-2">
              <span className="font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Quick Shortcuts
              </span>
              <Link to="/network" className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 font-semibold text-slate-700">
                <span className="flex items-center gap-2"><span>👥</span> College Network</span>
                <span className="text-slate-400">→</span>
              </Link>
              <Link to="/notifications" className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 font-semibold text-slate-700">
                <span className="flex items-center gap-2"><span>🔔</span> Notifications</span>
                <span className="text-slate-400">→</span>
              </Link>
              <Link to="/notifications/settings" className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 font-semibold text-slate-700">
                <span className="flex items-center gap-2"><span>⚙️</span> Email Preferences</span>
                <span className="text-slate-400">→</span>
              </Link>
              <Link to="/security" className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 font-semibold text-slate-700">
                <span className="flex items-center gap-2"><span>🛡️</span> Trusted Devices</span>
                <span className="text-slate-400">→</span>
              </Link>
            </div>
          </aside>

          {/* Middle Column: Create Post & Feed Stream */}
          <section className="lg:col-span-6 space-y-5">
            <CreatePostCard user={user} onPostCreated={handlePostCreated} />

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="bg-white rounded-2xl p-6 border border-slate-200 animate-pulse space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-slate-200" />
                      <div className="space-y-2 flex-1">
                        <div className="h-3 bg-slate-200 rounded w-1/3" />
                        <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                      </div>
                    </div>
                    <div className="h-16 bg-slate-100 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center shadow-xs space-y-3">
                <span className="text-4xl block">📢</span>
                <h3 className="font-bold text-slate-800 text-base">The feed is waiting for its first post!</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Share an update, resume PDF, internship announcement, or career insight with your college network.
                </p>
              </div>
            ) : (
              <>
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUserId={user.id}
                    isFollowing={followingIds.has(post.author?.id)}
                    onToggleFollow={handleToggleFollow}
                    onPostUpdated={handlePostUpdated}
                    onPostDeleted={handlePostDeleted}
                    onRepostCreated={handlePostCreated}
                  />
                ))}

                {hasMore && (
                  <div ref={sentinelRef} className="text-center py-4">
                    <button
                      type="button"
                      disabled={isLoadingMore}
                      onClick={() => fetchFeedPage(page + 1, true)}
                      className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-xs cursor-pointer"
                    >
                      {isLoadingMore ? "Loading more posts..." : "Load More Posts"}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Right Column: Suggestions & Invitations */}
          <aside className="lg:col-span-3 space-y-5">
            <PendingRequestsWidget currentUserId={user.id} onActionCompleted={fetchNetworkCounts} />
            <CollegeSuggestionsWidget currentUserId={user.id} collegeName={user.college} limit={5} />
          </aside>
        </div>
      </main>
    </div>
  );
}

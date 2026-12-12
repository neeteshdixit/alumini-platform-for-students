import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import PostCard from "../components/feed/PostCard";
import { useRealtime } from "../context/RealtimeContext";

export default function PostDetailsPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { subscribeEvent } = useRealtime();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");

  const [post, setPost] = useState(null);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);

  const loadPost = useCallback(async () => {
    if (!postId) return;
    try {
      const res = await fetch(`http://localhost:8080/api/posts/${postId}?userId=${user.id || ""}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setPost(data.data);
      } else {
        setPost(null);
      }
    } catch (err) {
      setPost(null);
    } finally {
      setIsLoading(false);
    }
  }, [postId, user.id]);

  const loadFollowing = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`http://localhost:8080/api/follows/following-ids?userId=${user.id}`);
      const data = await res.json();
      if (res.ok && data.success) setFollowingIds(new Set(data.data || []));
    } catch (err) {}
  }, [user?.id]);

  useEffect(() => {
    loadPost();
    loadFollowing();
  }, [loadPost, loadFollowing]);

  useEffect(() => {
    return subscribeEvent("feed-update", (evt) => {
      if (evt.postId === Number(postId) || evt.post?.id === Number(postId)) {
        loadPost();
      }
    });
  }, [subscribeEvent, postId, loadPost]);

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
    } catch (err) {}
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/feed" className="text-xs font-bold text-blue-700 hover:underline">
            ← Back to Feed
          </Link>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200 animate-pulse h-64" />
        ) : !post ? (
          <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center space-y-2">
            <span className="text-4xl block">📄</span>
            <h2 className="text-lg font-bold text-slate-800">Post not found</h2>
            <p className="text-xs text-slate-500">This post may have been deleted by its author.</p>
          </div>
        ) : (
          <PostCard
            post={post}
            currentUserId={user.id}
            isFollowing={followingIds.has(post.author?.id)}
            onToggleFollow={handleToggleFollow}
            onPostUpdated={(updated) => setPost(updated)}
            onPostDeleted={() => navigate("/feed")}
            defaultExpandPdf
          />
        )}
      </main>
    </div>
  );
}

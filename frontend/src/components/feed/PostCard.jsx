import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CommentSection from "./CommentSection";
import AttachmentRenderer from "./AttachmentRenderer";
import ConfirmModal from "../common/ConfirmModal";
import { useToast } from "../common/ToastProvider";

export default function PostCard({
  post,
  currentUserId,
  isFollowing = false,
  onToggleFollow,
  onPostUpdated,
  onPostDeleted,
  onRepostCreated,
  defaultExpandPdf = false,
}) {
  const { showToast } = useToast();
  const [isLiked, setIsLiked] = useState(post.likedByCurrentUser || false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [showComments, setShowComments] = useState(false);
  const [sharesCount, setSharesCount] = useState(post.sharesCount || 0);
  const [repostCount, setRepostCount] = useState(post.repostCount || 0);
  const [isReposting, setIsReposting] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || "");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    setIsLiked(post.likedByCurrentUser || false);
    setLikesCount(post.likesCount || 0);
    setCommentsCount(post.commentsCount || 0);
    setSharesCount(post.sharesCount || 0);
    setRepostCount(post.repostCount || 0);
    setEditContent(post.content || "");
  }, [post]);

  const handleLike = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/posts/${post.id}/like?userId=${currentUserId}`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsLiked(data.data.likedByCurrentUser);
        setLikesCount(data.data.likesCount);
      }
    } catch (err) {
      showToast("Could not update reaction.", "error");
    }
  };

  const handleShare = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/posts/${post.id}/share?userId=${currentUserId}`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSharesCount(data.data);
      } else {
        setSharesCount((c) => c + 1);
      }
      const postUrl = `${window.location.origin}/posts/${post.id}`;
      await navigator.clipboard?.writeText(postUrl);
      showToast("Post link copied to clipboard!", "success");
    } catch (err) {
      showToast("Could not share post.", "error");
    }
  };

  const handleRepost = async () => {
    const thoughts = prompt("Add your thoughts to this repost (optional):", "Check out this update!");
    if (thoughts === null) return;

    setIsReposting(true);
    try {
      const res = await fetch(`http://localhost:8080/api/posts/${post.id}/repost?userId=${currentUserId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thoughts: thoughts.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRepostCount((c) => c + 1);
        showToast("Reposted to your feed!", "success");
        if (onRepostCreated) onRepostCreated(data.data);
      } else {
        showToast(data.message || "Could not repost.", "error");
      }
    } catch (err) {
      showToast("Could not repost.", "error");
    } finally {
      setIsReposting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editContent.trim()) return;
    setIsSavingEdit(true);
    try {
      const res = await fetch(`http://localhost:8080/api/posts/${post.id}?userId=${currentUserId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editContent.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsEditing(false);
        showToast("Post updated!", "success");
        if (onPostUpdated) onPostUpdated(data.data);
      } else {
        showToast(data.message || "Could not update post.", "error");
      }
    } catch (err) {
      showToast("Backend connection error.", "error");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeletePost = async () => {
    setConfirmDeleteOpen(false);
    try {
      const res = await fetch(`http://localhost:8080/api/posts/${post.id}?userId=${currentUserId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Post deleted.", "success");
        if (onPostDeleted) onPostDeleted(post.id);
      } else {
        showToast(data.message || "Could not delete post.", "error");
      }
    } catch (err) {
      showToast("Could not delete post.", "error");
    }
  };

  const author = post.author || {};
  const isOwner = author.id && author.id === currentUserId;
  const isRepost = !!post.originalPost;
  const profileLink = author.id ? `/profile/${author.id}` : "/feed";

  return (
    <>
      <article className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs hover:border-slate-300 transition-all">
        {isRepost && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-3 pb-2 border-b border-slate-100">
            <span>🔄</span>
            <Link to={profileLink} className="hover:text-blue-600">{author.fullName}</Link>
            <span>reposted this</span>
          </div>
        )}

        {/* Author Header */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={profileLink} className="shrink-0">
              {author.profilePicture ? (
                <img
                  src={author.profilePicture}
                  alt={author.fullName}
                  className="w-11 h-11 rounded-full object-cover border border-slate-200 shadow-2xs"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-blue-600 text-white font-extrabold flex items-center justify-center text-base shadow-xs">
                  {author.fullName ? author.fullName.charAt(0).toUpperCase() : "U"}
                </div>
              )}
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={profileLink}
                  className="text-sm font-bold text-slate-900 hover:text-blue-600 transition-colors truncate"
                >
                  {author.fullName || "Community Member"}
                </Link>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  author.role === "ALUMNI"
                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                    : author.role === "ADMIN"
                    ? "bg-purple-50 text-purple-800 border border-purple-200"
                    : "bg-blue-50 text-blue-800 border border-blue-200"
                }`}>
                  {author.role === "ALUMNI" ? "💼 Alumni" : author.role === "ADMIN" ? "🛡️ Admin" : "🎓 Student"}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium truncate">
                {author.headline
                  ? author.headline
                  : author.role === "ALUMNI"
                  ? (author.designation ? `${author.designation} at ${author.company || author.college}` : author.college)
                  : `${author.branch || "Student"} • ${author.college}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {author.id && !isOwner && onToggleFollow && (
              <button
                onClick={() => onToggleFollow(author.id)}
                title={isFollowing ? "Unfollow user" : "Follow for updates"}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  isFollowing
                    ? "bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                    : "bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200"
                }`}
              >
                {isFollowing ? "✓ Following" : "+ Follow"}
              </button>
            )}

            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing((v) => !v)}
                  title="Edit post"
                  className="px-2 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                >
                  ✏️
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  title="Delete post"
                  className="px-2 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  🗑️
                </button>
              </>
            )}

            <Link
              to={`/posts/${post.id}`}
              title="Open post details"
              className="text-[11px] text-slate-400 hover:text-blue-600 font-medium ml-1"
            >
              {post.createdAt ? new Date(post.createdAt).toLocaleDateString([], { month: "short", day: "numeric" }) : "Recently"}
              {post.updatedAt ? " (edited)" : ""}
            </Link>
          </div>
        </div>

        {/* Post Text / Inline Editor */}
        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="mb-3.5 space-y-2">
            <textarea
              rows={3}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-blue-400 text-sm outline-none focus:ring-2 focus:ring-blue-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditContent(post.content || "");
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-800 hover:bg-blue-900 cursor-pointer"
              >
                {isSavingEdit ? "Saving..." : "Save Edit"}
              </button>
            </div>
          </form>
        ) : (
          <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line mb-3.5">
            {post.content}
          </div>
        )}

        {/* Attachments (Images, PDFs, Resumes, DOC/DOCX) */}
        <AttachmentRenderer
          attachments={post.attachments}
          mediaUrl={post.mediaUrl}
          defaultExpandPdf={defaultExpandPdf}
        />

        {/* Embedded Original Post (if Repost) */}
        {isRepost && post.originalPost && (
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 mb-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link
                  to={`/profile/${post.originalPost.author?.id}`}
                  className="text-xs font-bold text-slate-800 hover:text-blue-600"
                >
                  {post.originalPost.author?.fullName || "Original Author"}
                </Link>
                <span className="text-[10px] text-slate-400">
                  • {post.originalPost.author?.college}
                </span>
              </div>
              <Link to={`/posts/${post.originalPost.id}`} className="text-[11px] font-semibold text-blue-600 hover:underline">
                View Post →
              </Link>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {post.originalPost.content}
            </p>
            <AttachmentRenderer
              attachments={post.originalPost.attachments}
              mediaUrl={post.originalPost.mediaUrl}
            />
          </div>
        )}

        {/* Metrics Row */}
        <div className="flex items-center justify-between text-xs text-slate-400 py-2 border-t border-slate-100">
          <span>❤️ {likesCount} {likesCount === 1 ? "Like" : "Likes"}</span>
          <div className="flex gap-3">
            <span>💬 {commentsCount} Comments</span>
            <span>🔄 {repostCount} Reposts</span>
            <span>🔗 {sharesCount} Shares</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-4 gap-1 pt-2 border-t border-slate-100 text-xs font-semibold">
          <button
            onClick={handleLike}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              isLiked ? "bg-rose-50 text-rose-600 font-bold" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>{isLiked ? "❤️" : "🤍"}</span>
            <span>Like</span>
          </button>

          <button
            onClick={() => setShowComments(!showComments)}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              showComments ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>💬</span>
            <span>Comment</span>
          </button>

          <button
            onClick={handleRepost}
            disabled={isReposting}
            className="py-2 rounded-xl flex items-center justify-center gap-1.5 text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <span>🔄</span>
            <span>Repost</span>
          </button>

          <button
            onClick={handleShare}
            className="py-2 rounded-xl flex items-center justify-center gap-1.5 text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <span>🔗</span>
            <span>Share</span>
          </button>
        </div>

        {showComments && (
          <CommentSection
            postId={post.id}
            currentUserId={currentUserId}
            initialComments={post.comments || []}
            onCommentAdded={() => setCommentsCount((c) => c + 1)}
          />
        )}
      </article>

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        title="Delete Post"
        message="Are you sure you want to permanently delete this post and its comments? This action cannot be undone."
        confirmLabel="Delete Post"
        onConfirm={handleDeletePost}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}

import React, { useState } from "react";
import CommentSection from "./CommentSection";

export default function PostCard({ post, currentUserId, isFollowing = false, onToggleFollow, onPostUpdated, onRepostCreated }) {
  const [isLiked, setIsLiked] = useState(post.likedByCurrentUser || false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [showComments, setShowComments] = useState(false);
  const [sharesCount, setSharesCount] = useState(post.sharesCount || 0);
  const [repostCount, setRepostCount] = useState(post.repostCount || 0);
  const [isReposting, setIsReposting] = useState(false);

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
      console.error("Could not toggle like:", err);
    }
  };

  const handleShare = async () => {
    try {
      await fetch(`http://localhost:8080/api/posts/${post.id}/share`, { method: "POST" });
      setSharesCount(sharesCount + 1);
      navigator.clipboard?.writeText(window.location.href);
      alert("Post link copied to clipboard!");
    } catch (err) {
      console.error("Could not share:", err);
    }
  };

  const handleRepost = async () => {
    const thoughts = prompt("Add your thoughts to this repost (optional):", "Check out this update!");
    if (thoughts === null) return; // user cancelled

    setIsReposting(true);
    try {
      const res = await fetch(`http://localhost:8080/api/posts/${post.id}/repost?userId=${currentUserId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thoughts: thoughts.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRepostCount(repostCount + 1);
        if (onRepostCreated) onRepostCreated(data.data);
      }
    } catch (err) {
      console.error("Could not repost:", err);
    } finally {
      setIsReposting(false);
    }
  };

  const author = post.author || {};
  const isRepost = !!post.originalPost;

  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs hover:border-slate-300 transition-all">
      
      {/* Repost Badge if applicable */}
      {isRepost && (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-3 pb-2 border-b border-slate-100">
          <span>🔄</span>
          <span>{author.fullName} reposted this</span>
        </div>
      )}

      {/* Author Header */}
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-3">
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

          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer">
                {author.fullName || "Community Member"}
              </h4>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                author.role === "ALUMNI" ? "bg-amber-50 text-amber-800 border border-amber-200" : "bg-blue-50 text-blue-800 border border-blue-200"
              }`}>
                {author.role === "ALUMNI" ? "💼 Alumni" : "🎓 Student"}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {author.role === "ALUMNI" ? (author.designation ? `${author.designation} at ${author.company}` : author.college) : `${author.branch || "Student"} • ${author.college}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {author.id && author.id !== currentUserId && onToggleFollow && (
            <button
              onClick={() => onToggleFollow(author.id)}
              title={isFollowing ? "Unfollow user" : "Follow to receive email alerts on new posts"}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                isFollowing
                  ? "bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200"
              }`}
            >
              {isFollowing ? "✓ Following" : "+ Follow"}
            </button>
          )}
          <span className="text-[11px] text-slate-400">
            {post.createdAt ? new Date(post.createdAt).toLocaleDateString([], { month: "short", day: "numeric" }) : "Recently"}
          </span>
        </div>
      </div>

      {/* Post Text Content */}
      <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line mb-3.5">
        {post.content}
      </div>

      {/* Media Image Attachment */}
      {post.mediaUrl && (
        <div className="mb-4 rounded-xl overflow-hidden border border-slate-200 max-h-96 bg-slate-100 flex items-center justify-center">
          <img
            src={post.mediaUrl}
            alt="Post Attachment"
            className="w-full h-full object-cover"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        </div>
      )}

      {/* Embedded Original Post (if Repost) */}
      {isRepost && post.originalPost && (
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 mb-3 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800">
              {post.originalPost.author?.fullName || "Original Author"}
            </span>
            <span className="text-[10px] text-slate-400">
              • {post.originalPost.author?.college}
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
            {post.originalPost.content}
          </p>
          {post.originalPost.mediaUrl && (
            <img
              src={post.originalPost.mediaUrl}
              alt="Original media"
              className="rounded-lg max-h-48 w-full object-cover mt-2"
            />
          )}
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
        {/* Like */}
        <button
          onClick={handleLike}
          className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            isLiked ? "bg-rose-50 text-rose-600 font-bold" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <span>{isLiked ? "❤️" : "🤍"}</span>
          <span>Like</span>
        </button>

        {/* Comment */}
        <button
          onClick={() => setShowComments(!showComments)}
          className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            showComments ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <span>💬</span>
          <span>Comment</span>
        </button>

        {/* Repost */}
        <button
          onClick={handleRepost}
          disabled={isReposting}
          className="py-2 rounded-xl flex items-center justify-center gap-1.5 text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
        >
          <span>🔄</span>
          <span>Repost</span>
        </button>

        {/* Share */}
        <button
          onClick={handleShare}
          className="py-2 rounded-xl flex items-center justify-center gap-1.5 text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
        >
          <span>🔗</span>
          <span>Share</span>
        </button>
      </div>

      {/* Expandable Comments Drawer */}
      {showComments && (
        <CommentSection
          postId={post.id}
          currentUserId={currentUserId}
          initialComments={post.comments || []}
          onCommentAdded={() => setCommentsCount(commentsCount + 1)}
        />
      )}

    </article>
  );
}

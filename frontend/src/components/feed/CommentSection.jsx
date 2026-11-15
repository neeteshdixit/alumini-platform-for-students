import React, { useState } from "react";

export default function CommentSection({ postId, currentUserId, initialComments = [], onCommentAdded }) {
  const [comments, setComments] = useState(initialComments);
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`http://localhost:8080/api/posts/${postId}/comment?userId=${currentUserId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentText.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updated = [...comments, data.data];
        setComments(updated);
        setCommentText("");
        if (onCommentAdded) onCommentAdded(data.data);
      }
    } catch (err) {
      console.error("Could not post comment:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-4 mt-3 border-t border-slate-100 space-y-3">
      {/* Existing Comments */}
      {comments.length > 0 && (
        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2.5 text-xs bg-slate-50 p-2.5 rounded-xl">
              {c.author?.profilePicture ? (
                <img
                  src={c.author.profilePicture}
                  alt={c.author.fullName}
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                  {c.author?.fullName ? c.author.fullName.charAt(0).toUpperCase() : "U"}
                </div>
              )}
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">{c.author?.fullName || "User"}</span>
                  <span className="text-[10px] text-slate-400">
                    {c.createdAt ? new Date(c.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                  </span>
                </div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">{c.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add New Comment Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a constructive comment..."
          className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:border-blue-600 outline-none transition-all"
        />
        <button
          type="submit"
          disabled={isSubmitting || !commentText.trim()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-xs rounded-xl transition-all cursor-pointer shadow-2xs"
        >
          {isSubmitting ? "..." : "Reply"}
        </button>
      </form>
    </div>
  );
}

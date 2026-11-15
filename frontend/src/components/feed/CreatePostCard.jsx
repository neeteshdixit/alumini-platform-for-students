import React, { useState } from "react";
import FileUploadInput from "../common/FileUploadInput";

export default function CreatePostCard({ user, onPostCreated }) {
  const [content, setContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [showMediaInput, setShowMediaInput] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`http://localhost:8080/api/posts/create?userId=${user.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          mediaUrl: mediaUrl.trim() || null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setContent("");
        setMediaUrl("");
        setShowMediaInput(false);
        if (onPostCreated) onPostCreated(data.data);
      } else {
        alert(data.message || "Failed to publish post.");
      }
    } catch (err) {
      alert("Could not connect to backend server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
      <div className="flex items-start gap-3">
        {user.profilePicture ? (
          <img
            src={user.profilePicture}
            alt={user.fullName}
            className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0">
            {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex-1 space-y-3">
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`What's on your mind, ${user.fullName ? user.fullName.split(" ")[0] : "there"}? Share an update, event, or advice...`}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm outline-none resize-none transition-all"
          />

          {/* Media input toggle */}
          {showMediaInput && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <FileUploadInput
                value={mediaUrl}
                onChange={(url) => setMediaUrl(url)}
                placeholder="Paste image link or upload photo directly"
                label="Post Photo / Document"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setShowMediaInput(!showMediaInput)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span>📷</span>
              <span>{showMediaInput ? "Hide Attachment" : "Add Photo / File"}</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !content.trim()}
              className="px-5 py-2 bg-blue-900 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              {isSubmitting ? "Posting..." : "Publish Post →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

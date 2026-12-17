import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import PasswordInput from "./PasswordInput";
import { useToast } from "./ToastProvider";
import { clearAuthSession } from "../../utils/authSession";

export default function DeleteAccountModal({ isOpen, user, onClose }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [password, setPassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleConfirmDelete = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setError("Please enter your current password to confirm.");
      return;
    }

    setIsDeleting(true);
    setError("");
    try {
      const res = await fetch("http://localhost:8080/api/auth/account", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        clearAuthSession();
        showToast("Your account has been permanently deleted.", "info");
        onClose();
        navigate("/signup", { replace: true });
      } else {
        setError(data.message || "Could not delete account.");
      }
    } catch (err) {
      setError("Could not connect to backend server on port 8080.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-red-200 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-red-700">⚠️ Delete My Account</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Permanent action for <strong>{user.email}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
          <p className="font-bold">This will permanently remove:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            <li>Your profile, work experiences, and skills</li>
            <li>All your posts, comments, likes, and attachments</li>
            <li>Your connections, followers, messages, and notifications</li>
          </ul>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-100 border border-red-300 text-red-800 text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleConfirmDelete} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Enter Password to Confirm
            </label>
            <PasswordInput
              name="confirmDeletePassword"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="px-4 py-2.5 rounded-xl border border-slate-300 focus:border-red-600 text-sm outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isDeleting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              {isDeleting ? "Deleting Account..." : "Permanently Delete Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import React, { useState } from "react";
import FileUploadInput from "../common/FileUploadInput";
import { saveAuthSession } from "../../utils/authSession";
import { useToast } from "../common/ToastProvider";

export default function BioModal({ user, isOpen, onClose, onSave }) {
  const { showToast } = useToast();
  if (!isOpen) return null;

  const [formData, setFormData] = useState({
    fullName: user.fullName || "",
    headline: user.headline || "",
    bio: user.bio || "",
    skills: user.skills || "",
    education: user.education || "",
    profilePicture: user.profilePicture || "",
    coverImage: user.coverImage || "",
    college: user.college || "",
    company: user.company || "",
    designation: user.designation || "",
    branch: user.branch || "",
    rollNumber: user.rollNumber || "",
    batch: user.batch || "",
    batchStart: user.batchStart || "2020",
    batchEnd: user.batchEnd || "2024",
    verificationDocumentUrl: user.verificationDocumentUrl || "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.college.trim()) {
      setError("Full name and college are required.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch(`http://localhost:8080/api/profile/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const res = await response.json();

      if (response.ok && res.success) {
        saveAuthSession(res.data);
        showToast("Profile updated successfully!", "success");
        onSave(res.data);
        onClose();
      } else {
        setError(res.message || "Failed to update profile.");
      }
    } catch (err) {
      setError("Server connection failed. Is Spring Boot running?");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-xl font-extrabold text-slate-900">Edit Profile & Details</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Profile Picture */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center gap-3">
              {formData.profilePicture ? (
                <img
                  src={formData.profilePicture}
                  alt="Avatar"
                  className="w-12 h-12 rounded-full object-cover border border-slate-300 shadow-xs"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-slate-200 text-slate-500 font-bold flex items-center justify-center text-sm">
                  {formData.fullName ? formData.fullName.charAt(0) : "U"}
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-slate-800">Profile Photo</p>
                <p className="text-[10px] text-slate-400">Upload JPG/PNG or paste URL</p>
              </div>
            </div>
            <FileUploadInput
              value={formData.profilePicture}
              onChange={(url) => setFormData({ ...formData, profilePicture: url })}
              placeholder="Paste image link or upload file"
              label=""
            />
          </div>

          {/* Cover Banner Image */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <p className="text-xs font-bold text-slate-800">Cover Banner Image</p>
            <FileUploadInput
              value={formData.coverImage}
              onChange={(url) => setFormData({ ...formData, coverImage: url })}
              placeholder="Paste cover banner image URL or upload"
              label=""
            />
          </div>

          {/* Full Name & Headline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Full Name *</label>
              <input
                type="text"
                name="fullName"
                required
                value={formData.fullName}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Profile Headline</label>
              <input
                type="text"
                name="headline"
                value={formData.headline}
                onChange={handleChange}
                placeholder="e.g. Full-Stack Developer | Spring Boot & React"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
              />
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">About / Bio</label>
            <textarea
              name="bio"
              rows={3}
              value={formData.bio}
              onChange={handleChange}
              placeholder="Share your background, goals, and achievements..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
            />
          </div>

          {/* Skills */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Skills (Comma-Separated)
            </label>
            <input
              type="text"
              name="skills"
              value={formData.skills}
              onChange={handleChange}
              placeholder="e.g. Java, Spring Boot, React, PostgreSQL, System Design"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
            />
          </div>

          {/* Education */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Education Details
            </label>
            <textarea
              name="education"
              rows={2}
              value={formData.education}
              onChange={handleChange}
              placeholder="e.g. B.Tech in Computer Science & Engineering, IIT Kharagpur (2021 - 2025), CGPA 8.9"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
            />
          </div>

          {/* College */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">College / Institution *</label>
            <input
              type="text"
              name="college"
              required
              value={formData.college}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
            />
          </div>

          {/* Batch Duration */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Batch Start Year</label>
              <input
                type="text"
                name="batchStart"
                placeholder="e.g. 2020"
                value={formData.batchStart}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Batch End Year</label>
              <input
                type="text"
                name="batchEnd"
                placeholder="e.g. 2024"
                value={formData.batchEnd}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
              />
            </div>
          </div>

          {user.role === "ALUMNI" ? (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Department / Branch</label>
                <input
                  type="text"
                  name="branch"
                  value={formData.branch}
                  onChange={handleChange}
                  placeholder="e.g. Computer Science"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Company</label>
                  <input
                    type="text"
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    placeholder="e.g. Microsoft"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Designation</label>
                  <input
                    type="text"
                    name="designation"
                    value={formData.designation}
                    onChange={handleChange}
                    placeholder="e.g. Senior SDE"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/70">
                <p className="text-xs font-bold text-amber-900 mb-1">🎓 Alumni Proof Document (Degree / Marksheet)</p>
                <FileUploadInput
                  value={formData.verificationDocumentUrl}
                  onChange={(url) => setFormData({ ...formData, verificationDocumentUrl: url })}
                  placeholder="Upload proof PDF/Image or paste URL"
                  label=""
                />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Branch</label>
                <input
                  type="text"
                  name="branch"
                  value={formData.branch}
                  onChange={handleChange}
                  placeholder="e.g. Computer Science"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Roll Number</label>
                <input
                  type="text"
                  name="rollNumber"
                  value={formData.rollNumber}
                  onChange={handleChange}
                  placeholder="e.g. 0101CS211045"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-xs cursor-pointer"
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

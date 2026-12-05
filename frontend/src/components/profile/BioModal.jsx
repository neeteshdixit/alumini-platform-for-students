import React, { useState } from "react";
import FileUploadInput from "../common/FileUploadInput";
import { saveAuthSession } from "../../utils/authSession";

export default function BioModal({ user, isOpen, onClose, onSave }) {
  if (!isOpen) return null;

  const [formData, setFormData] = useState({
    fullName: user.fullName || "",
    bio: user.bio || "",
    profilePicture: user.profilePicture || "",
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
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-xl font-extrabold text-slate-900">
            Edit Profile & Bio
          </h2>
          <button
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
          
          {/* Profile Picture: File Upload or Paste URL */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3 mb-2">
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

          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Full Name
            </label>
            <input
              type="text"
              name="fullName"
              required
              value={formData.fullName}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
            />
          </div>

          {/* Bio */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              About / Bio (LinkedIn Style)
            </label>
            <textarea
              name="bio"
              rows={3}
              value={formData.bio}
              onChange={handleChange}
              placeholder="e.g. 3rd Year CS Student passionate about AI & Web Development | Looking for Software Internships..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
            />
          </div>

          {/* College */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              College / Institution
            </label>
            <input
              type="text"
              name="college"
              required
              value={formData.college}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 outline-none"
            />
          </div>

          {/* Batch Duration: Start Year to End Year */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Batch Start Year
              </label>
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
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Batch End Year
              </label>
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

          {/* Role specific fields */}
          {user.role === "ALUMNI" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Company</label>
                  <input
                    type="text"
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    placeholder="e.g. Google / Microsoft"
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

              {/* Alumni Verification Document Upload */}
              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/70">
                <p className="text-xs font-bold text-amber-900 mb-1">
                  🎓 Alumni Proof Document (Degree / Marksheet)
                </p>
                <p className="text-[11px] text-amber-700 mb-2">
                  Admin will review this document to grant your "Verified Alumnus" status.
                </p>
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

          {/* Actions */}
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

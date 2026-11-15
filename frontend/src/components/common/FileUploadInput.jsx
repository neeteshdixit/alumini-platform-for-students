import React, { useState } from "react";

export default function FileUploadInput({ value, onChange, placeholder = "Image or Document URL", label = "File / Image" }) {
  const [mode, setMode] = useState("file"); // "file" | "url"
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://localhost:8080/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        onChange(data.data.url);
      } else {
        setUploadError(data.message || "Upload failed.");
      }
    } catch (err) {
      setUploadError("Could not connect to backend server. Make sure port 8080 is active.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label className="font-bold text-slate-700 uppercase tracking-wider">{label}</label>
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMode("file")}
            className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
              mode === "file" ? "bg-white text-blue-700 shadow-2xs font-bold" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            📁 Upload File
          </button>
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
              mode === "url" ? "bg-white text-blue-700 shadow-2xs font-bold" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            🔗 Paste URL
          </button>
        </div>
      </div>

      {mode === "file" ? (
        <div>
          <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl bg-slate-50 hover:bg-blue-50/50 cursor-pointer transition-all text-xs font-semibold text-slate-600">
            <span>{isUploading ? "⏳ Uploading to Server..." : "📤 Click to Select File from Computer"}</span>
            <input
              type="file"
              onChange={handleFileSelect}
              disabled={isUploading}
              className="hidden"
            />
          </label>
          {value && (
            <div className="mt-1.5 flex items-center justify-between px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-medium truncate">
              <span className="truncate">✓ Uploaded: {value}</span>
              <button type="button" onClick={() => onChange("")} className="text-slate-400 hover:text-red-600 ml-2">✕</button>
            </div>
          )}
        </div>
      ) : (
        <input
          type="url"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:border-blue-600 outline-none"
        />
      )}

      {uploadError && (
        <p className="text-[11px] text-red-600 font-medium">⚠️ {uploadError}</p>
      )}
    </div>
  );
}

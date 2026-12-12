import React, { useState } from "react";

const ALLOWED_EXTENSIONS = [
  "jpg", "jpeg", "png", "gif", "webp",
  "pdf", "doc", "docx", "txt", "ppt", "pptx", "xls", "xlsx", "rtf",
];
const MAX_SIZE_MB = 15;

export default function FileUploadInput({
  value,
  onChange,
  multiple = false,
  attachments = [],
  onAttachmentsChange,
  placeholder = "Image or Document URL",
  label = "File / Image",
}) {
  const [mode, setMode] = useState("file"); // "file" | "url"
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");

  const uploadSingleWithProgress = (file) => {
    return new Promise((resolve, reject) => {
      const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        reject(new Error(`Unsupported file type (.${ext || "unknown"}). Allowed: JPG, PNG, GIF, WEBP, PDF, DOC, DOCX, TXT, PPT, XLS.`));
        return;
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        reject(new Error(`"${file.name}" exceeds the ${MAX_SIZE_MB} MB size limit.`));
        return;
      }

      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append("file", file);

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
        }
      };

      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText || "{}");
          if (xhr.status >= 200 && xhr.status < 300 && data.success) {
            resolve({
              fileUrl: data.data.url,
              fileName: data.data.fileName || file.name,
              fileType: data.data.fileType || file.type,
              category: data.data.category,
              fileSize: data.data.fileSize || file.size,
            });
          } else {
            reject(new Error(data.message || `Upload failed for ${file.name}.`));
          }
        } catch (err) {
          reject(new Error(`Invalid server response while uploading ${file.name}.`));
        }
      };

      xhr.onerror = () => {
        reject(new Error("Could not connect to backend server on port 8080."));
      };

      xhr.open("POST", "http://localhost:8080/api/upload");
      xhr.send(formData);
    });
  };

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError("");

    try {
      if (multiple && onAttachmentsChange) {
        const uploadedList = [];
        for (const file of files) {
          const meta = await uploadSingleWithProgress(file);
          uploadedList.push(meta);
        }
        onAttachmentsChange([...attachments, ...uploadedList]);
      } else {
        const meta = await uploadSingleWithProgress(files[0]);
        if (onChange) onChange(meta.fileUrl, meta);
      }
    } catch (err) {
      setUploadError(err.message || "File upload failed.");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      e.target.value = "";
    }
  };

  const removeAttachment = (index) => {
    if (!onAttachmentsChange) return;
    onAttachmentsChange(attachments.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        {label ? <label className="font-bold text-slate-700 uppercase tracking-wider">{label}</label> : <span />}
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMode("file")}
            className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
              mode === "file" ? "bg-white text-blue-700 shadow-2xs font-bold" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            📁 Upload File{multiple ? "s" : ""}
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
          <label className="flex flex-col items-center justify-center gap-1 px-4 py-3.5 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl bg-slate-50 hover:bg-blue-50/50 cursor-pointer transition-all text-xs font-semibold text-slate-600">
            <span>
              {isUploading
                ? `⏳ Uploading... ${uploadProgress}%`
                : multiple
                ? "📤 Select Images, PDF Resumes, or DOC/DOCX Files (Max 15MB)"
                : "📤 Click to Select File from Computer (Max 15MB)"}
            </span>
            <span className="text-[10px] font-normal text-slate-400">
              Supports JPG, PNG, WEBP, GIF, PDF, DOC, DOCX, TXT, PPT, XLS
            </span>
            <input
              type="file"
              multiple={multiple}
              accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.txt,.ppt,.pptx,.xls,.xlsx,.rtf"
              onChange={handleFileSelect}
              disabled={isUploading}
              className="hidden"
            />
          </label>

          {/* Upload Progress Bar */}
          {isUploading && (
            <div className="mt-2 w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          {/* Single upload badge */}
          {!multiple && value && (
            <div className="mt-2 flex items-center justify-between px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-medium">
              <span className="truncate">✓ Attached: {value.split("/").pop()}</span>
              <button
                type="button"
                onClick={() => onChange && onChange("")}
                className="text-slate-400 hover:text-red-600 ml-2 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Multi-attachment chips */}
          {multiple && attachments.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {attachments.map((att, idx) => (
                <div
                  key={`${att.fileUrl}-${idx}`}
                  className="flex items-center justify-between px-3 py-1.5 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span>{att.category === "IMAGE" ? "🖼️" : att.category === "PDF" ? "📕" : "📄"}</span>
                    <span className="font-semibold truncate">{att.fileName}</span>
                    {att.fileSize ? (
                      <span className="text-[10px] text-emerald-700 shrink-0">
                        ({(att.fileSize / 1024).toFixed(0)} KB)
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttachment(idx)}
                    className="text-slate-400 hover:text-red-600 ml-2 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="url"
            value={multiple ? "" : value || ""}
            onChange={(e) => {
              if (!multiple && onChange) onChange(e.target.value);
            }}
            onKeyDown={(e) => {
              if (multiple && e.key === "Enter") {
                e.preventDefault();
                const url = e.currentTarget.value.trim();
                if (url && onAttachmentsChange) {
                  const fileName = url.split("/").pop()?.split("?")[0] || "Attachment";
                  const lower = fileName.toLowerCase();
                  const category = lower.endsWith(".pdf") ? "PDF" : /\.(doc|docx|txt|ppt|pptx|xls|xlsx)$/i.test(lower) ? "DOCUMENT" : "IMAGE";
                  onAttachmentsChange([...attachments, { fileUrl: url, fileName, category }]);
                  e.currentTarget.value = "";
                }
              }
            }}
            placeholder={multiple ? "Paste URL and press Enter to attach" : placeholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:border-blue-600 outline-none"
          />
        </div>
      )}

      {uploadError && (
        <p className="text-[11px] text-red-600 font-semibold bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
          ⚠️ {uploadError}
        </p>
      )}
    </div>
  );
}

import React, { useState } from "react";

function detectCategory(att) {
  if (att.category) return att.category.toUpperCase();
  const url = (att.fileUrl || "").toLowerCase();
  const name = (att.fileName || "").toLowerCase();
  const type = (att.fileType || "").toLowerCase();
  if (url.endsWith(".pdf") || name.endsWith(".pdf") || type.includes("pdf")) return "PDF";
  if (
    /\.(doc|docx|txt|ppt|pptx|xls|xlsx|rtf)$/i.test(url) ||
    /\.(doc|docx|txt|ppt|pptx|xls|xlsx|rtf)$/i.test(name) ||
    type.includes("word") ||
    type.includes("document") ||
    type.includes("text")
  ) {
    return "DOCUMENT";
  }
  return "IMAGE";
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExtLabel(name = "", category = "DOCUMENT") {
  const parts = name.split(".");
  if (parts.length > 1) return parts.pop().toUpperCase();
  return category === "PDF" ? "PDF" : "DOC";
}

export default function AttachmentRenderer({ attachments = [], mediaUrl = null, defaultExpandPdf = false }) {
  const [expandedPdfMap, setExpandedPdfMap] = useState({});
  const [zoomImageUrl, setZoomImageUrl] = useState(null);

  const normalized =
    attachments && attachments.length > 0
      ? attachments
      : mediaUrl
      ? [
          {
            fileUrl: mediaUrl,
            fileName: mediaUrl.split("/").pop()?.split("?")[0] || "Attachment",
          },
        ]
      : [];

  if (normalized.length === 0) return null;

  const togglePdf = (idx) => {
    setExpandedPdfMap((prev) => ({
      ...prev,
      [idx]: prev[idx] === undefined ? !defaultExpandPdf : !prev[idx],
    }));
  };

  return (
    <>
      <div className="space-y-3 mb-4">
        {normalized.map((att, idx) => {
          const category = detectCategory(att);
          const fileName = att.fileName || att.fileUrl?.split("/").pop() || "Attachment";
          const extLabel = getExtLabel(fileName, category);
          const isPdfOpen = expandedPdfMap[idx] ?? defaultExpandPdf;

          if (category === "IMAGE") {
            return (
              <div
                key={`${att.fileUrl}-${idx}`}
                className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group relative"
              >
                <img
                  src={att.fileUrl}
                  alt={fileName}
                  onClick={() => setZoomImageUrl(att.fileUrl)}
                  className="w-full max-h-96 object-cover cursor-zoom-in"
                />
                <div className="flex items-center justify-between px-3 py-2 bg-white/95 border-t border-slate-100 text-xs">
                  <span className="text-slate-600 font-medium truncate">🖼️ {fileName}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setZoomImageUrl(att.fileUrl)}
                      className="text-blue-700 hover:underline font-semibold cursor-pointer"
                    >
                      View
                    </button>
                    <a
                      href={att.fileUrl}
                      download={fileName}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-600 hover:text-blue-700 font-semibold"
                    >
                      Download
                    </a>
                  </div>
                </div>
              </div>
            );
          }

          if (category === "PDF") {
            return (
              <div
                key={`${att.fileUrl}-${idx}`}
                className="rounded-xl border border-rose-200/80 bg-rose-50/40 overflow-hidden"
              >
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-rose-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                      PDF
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate" title={fileName}>
                        {fileName}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium">
                        PDF Document {att.fileSize ? `• ${formatSize(att.fileSize)}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePdf(idx)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer"
                    >
                      {isPdfOpen ? "Hide Preview" : "👁️ Preview PDF"}
                    </button>
                    <a
                      href={att.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
                    >
                      Open
                    </a>
                    <a
                      href={att.fileUrl}
                      download={fileName}
                      className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold"
                    >
                      ⬇ Download
                    </a>
                  </div>
                </div>

                {isPdfOpen && (
                  <div className="border-t border-rose-200 bg-white">
                    <iframe
                      src={att.fileUrl}
                      title={fileName}
                      className="w-full h-96"
                    />
                  </div>
                )}
              </div>
            );
          }

          // DOCUMENT (DOC, DOCX, TXT, PPT, XLS, etc.)
          return (
            <div
              key={`${att.fileUrl}-${idx}`}
              className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-blue-700 text-white font-black text-[11px] flex items-center justify-center shrink-0 shadow-2xs">
                  {extLabel}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate" title={fileName}>
                    {fileName}
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {extLabel} Attachment {att.fileSize ? `• ${formatSize(att.fileSize)}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={att.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold"
                >
                  👁️ View
                </a>
                <a
                  href={att.fileUrl}
                  download={fileName}
                  className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold"
                >
                  ⬇ Download
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox Image Modal */}
      {zoomImageUrl && (
        <div
          onClick={() => setZoomImageUrl(null)}
          className="fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img
            src={zoomImageUrl}
            alt="Full Preview"
            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </>
  );
}

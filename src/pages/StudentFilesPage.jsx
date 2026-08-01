// src/pages/StudentFilesPage.jsx
import { useEffect, useState } from "react";
import api from "../api/axios";

const TYPE_ICON = {
  video: "🎬",
  pdf: "📄",
  image: "🖼️",
  audio: "🎵",
};

const PREVIEWABLE = ["video", "pdf", "image", "audio"];

function formatSize(bytes) {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${Math.round(bytes / 1024)} KB`;
  return `${mb.toFixed(1)} MB`;
}

export default function StudentFilesPage() {
  const [groupedFiles, setGroupedFiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ─── حالة معاينة الملف الحالي ────────────────────────────────────────
  const [viewer, setViewer] = useState(null); // { title, type, blobUrl }
  const [viewerLoading, setViewerLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/student/files")
      .then((res) => { if (active) setGroupedFiles(res.data || {}); })
      .catch(() => { if (active) setError("حدث خطأ أثناء تحميل الملفات"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // تنظيف الـ blob لما نسكر المعاينة أو نغادر الصفحة
  useEffect(() => {
    return () => {
      if (viewer?.blobUrl) window.URL.revokeObjectURL(viewer.blobUrl);
    };
  }, [viewer]);

  const handleDownload = async (groupId, fileId, filename) => {
    try {
      const res = await api.get(`/groups/${groupId}/files/${fileId}/stream`, {
        responseType: "blob",
      });
      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
    } catch {
      alert("تعذر تحميل الملف، تأكد إنك مسجل بهذه المجموعة");
    }
  };

  const handlePreview = async (groupId, fileId, title, fileType) => {
    setViewerLoading(true);
    setViewer({ title, type: fileType, blobUrl: null });
    try {
      const res = await api.get(`/groups/${groupId}/files/${fileId}/stream`, {
        responseType: "blob",
      });
      const blobUrl = window.URL.createObjectURL(res.data);
      setViewer({ title, type: fileType, blobUrl });
    } catch {
      alert("تعذر فتح الملف، تأكد إنك مسجل بهذه المجموعة");
      setViewer(null);
    } finally {
      setViewerLoading(false);
    }
  };

  const closeViewer = () => {
    if (viewer?.blobUrl) window.URL.revokeObjectURL(viewer.blobUrl);
    setViewer(null);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">جاري التحميل...</div>;
  }
  if (error) {
    return <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4">{error}</div>;
  }

  const groupIds = Object.keys(groupedFiles);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">ملفاتي ومحاضراتي</h1>
        <p className="text-gray-500 text-sm mt-1">كل الملفات والمحاضرات الخاصة بمجموعاتك</p>
      </div>

      {groupIds.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          لا توجد ملفات متاحة حالياً
        </div>
      ) : (
        groupIds.map((groupId) => {
          const files = groupedFiles[groupId] || [];
          const groupName = files[0]?.group?.name || `مجموعة #${groupId}`;

          return (
            <div key={groupId} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-800 mb-4">{groupName}</h2>
              <ul className="divide-y divide-gray-50">
                {files.map((file) => {
                  const canPreview = PREVIEWABLE.includes(file.file_type);
                  return (
                    <li key={file.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl shrink-0">{TYPE_ICON[file.file_type] || "📎"}</span>
                        <div className="min-w-0">
                          <p className="text-gray-800 font-medium truncate">{file.title}</p>
                          {file.description && (
                            <p className="text-sm text-gray-500 truncate">{file.description}</p>
                          )}
                          <p className="text-xs text-gray-400 mt-0.5">
                            {file.original_name} {file.file_size ? `· ${formatSize(file.file_size)}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 shrink-0">
                        {canPreview && (
                          <button
                            onClick={() => handlePreview(file.group_id, file.id, file.title, file.file_type)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium"
                          >
                            👁️ عرض
                          </button>
                        )}
                        <button
                          onClick={() => handleDownload(file.group_id, file.id, file.original_name)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-sm font-medium"
                        >
                          ⬇️ تحميل
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })
      )}

      {/* ─── Modal المعاينة ──────────────────────────────────────────── */}
      {viewer && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          onClick={closeViewer}
        >
          <div
            className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800 truncate">{viewer.title}</h3>
              <button
                onClick={closeViewer}
                className="text-gray-400 hover:text-gray-700 text-xl leading-none px-2"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-auto flex items-center justify-center bg-gray-50 p-2">
              {viewerLoading || !viewer.blobUrl ? (
                <div className="text-gray-400 py-20">جاري التحميل...</div>
              ) : viewer.type === "video" ? (
                <video src={viewer.blobUrl} controls autoPlay className="max-h-[75vh] w-full rounded-lg" />
              ) : viewer.type === "audio" ? (
                <audio src={viewer.blobUrl} controls autoPlay className="w-full" />
              ) : viewer.type === "image" ? (
                <img src={viewer.blobUrl} alt={viewer.title} className="max-h-[75vh] max-w-full rounded-lg" />
              ) : viewer.type === "pdf" ? (
                <iframe src={viewer.blobUrl} title={viewer.title} className="w-full h-[75vh] rounded-lg" />
              ) : (
                <p className="text-gray-400 py-20">لا يمكن معاينة هذا النوع من الملفات</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
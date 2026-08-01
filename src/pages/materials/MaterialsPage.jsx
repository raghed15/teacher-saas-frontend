// src/pages/materials/MaterialsPage.jsx
//
// صفحة مستقلة (من القائمة الجانبية) تعرض كل مجموعات المدرس،
// وعند اختيار مجموعة تعرض ملفاتها/محاضراتها مع إمكانية:
// - رفع ملف أو فيديو جديد
// - تعديل العنوان/الوصف/الترتيب
// - حذف الملف
// - تحميل أو معاينة (فيديو) الملف
//
// ⚠️ ملاحظات قبل الاستخدام:
// 1) عدّل مسار useToast تحت حسب اسم الـ hook الفعلي عندك في ToastContext.
//    إذا الاسم مختلف (مثلاً useToastContext) بدّله بالسطر المشار له بـ TODO.
// 2) يفترض وجود endpoint: GET /groups يرجع مصفوفة فيها { id, name } على الأقل.
//    إذا اسم أو شكل الـ response مختلف عدّل fetchGroups تحت.
// 3) يحتاج تثبيت: npm install lucide-react (إذا مو مثبتة أصلاً)
// 4) الـ stream endpoint محمي بـ Bearer token، فـ <video> ما بقدر يبعت
//    Authorization header مباشرة، فعملنا fetch كـ blob بدل ما نحط src مباشر.
//    هاد مناسب لملفات متوسطة الحجم؛ لفيديوهات ضخمة جدًا يفضل لاحقًا
//    نعمل signed URL أو auth عبر query param/كوكي بدل ما نجيب الملف كامل بالذاكرة.

import { useState, useEffect, useCallback, useRef } from "react";
import api from "../../api/axios";
// TODO: عدّل هاد السطر حسب اسم الـ hook الفعلي عندك
import { useToast } from "../../context/ToastContext";
import {
  Upload,
  FileText,
  Video,
  Image as ImageIcon,
  File as FileIcon,
  Download,
  Trash2,
  Pencil,
  X,
  Play,
  Loader2,
  FolderOpen,
} from "lucide-react";

const FILE_ICONS = {
  video: Video,
  image: ImageIcon,
  pdf: FileText,
  document: FileText,
  other: FileIcon,
};

function formatBytes(bytes) {
  if (!bytes) return "-";
  const units = ["بايت", "ك.ب", "م.ب", "ج.ب"];
  let i = 0;
  let val = bytes;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i++;
  }
  return `${val.toFixed(1)} ${units[i]}`;
}

export default function MaterialsPage() {
  const { showToast } = useToast(); // TODO: عدّل حسب الـ API الفعلي لـ ToastContext

  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [selectedGroupId, setSelectedGroupId] = useState(null);

  const [files, setFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [editingFile, setEditingFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null); // { url, name }
  const [previewLoading, setPreviewLoading] = useState(false);

  const fileInputRef = useRef(null);

  // ─── جلب المجموعات ───────────────────────────────────────────────
  const fetchGroups = useCallback(async () => {
    setLoadingGroups(true);
    try {
      const res = await api.get("/groups");
      // عدّل هذا السطر إذا شكل الـ response مختلف (مثلاً res.data.data)
      const list = Array.isArray(res.data) ? res.data : res.data.data ?? [];
      setGroups(list);
      if (list.length > 0) setSelectedGroupId(list[0].id);
    } catch (err) {
      showToast?.("تعذر تحميل المجموعات.", "error");
    } finally {
      setLoadingGroups(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  // ─── جلب ملفات المجموعة المختارة ─────────────────────────────────
  const fetchFiles = useCallback(
    async (groupId) => {
      if (!groupId) return;
      setLoadingFiles(true);
      try {
        const res = await api.get(`/groups/${groupId}/files`);
        setFiles(Array.isArray(res.data) ? res.data : res.data.data ?? []);
      } catch (err) {
        showToast?.("تعذر تحميل ملفات المجموعة.", "error");
      } finally {
        setLoadingFiles(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (selectedGroupId) fetchFiles(selectedGroupId);
  }, [selectedGroupId, fetchFiles]);

  // ─── رفع ملف جديد ─────────────────────────────────────────────────
  async function handleUpload(e) {
    e.preventDefault();
    const form = e.target;
    const fileInput = fileInputRef.current;

    if (!fileInput?.files?.[0]) {
      showToast?.("الرجاء اختيار ملف.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("title", form.title.value);
    formData.append("description", form.description.value || "");
    formData.append("file", fileInput.files[0]);
    if (form.sort_order.value) {
      formData.append("sort_order", form.sort_order.value);
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      await api.post(`/groups/${selectedGroupId}/files`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });
      showToast?.("تم رفع الملف بنجاح.", "success");
      setShowUploadModal(false);
      form.reset();
      fetchFiles(selectedGroupId);
    } catch (err) {
      showToast?.(
        err.response?.data?.message || "حدث خطأ أثناء رفع الملف.",
        "error"
      );
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  // ─── تعديل ملف (عنوان/وصف/ترتيب) ────────────────────────────────
  async function handleUpdate(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api.put(`/groups/${selectedGroupId}/files/${editingFile.id}`, {
        title: form.title.value,
        description: form.description.value,
        sort_order: form.sort_order.value || 0,
      });
      showToast?.("تم تحديث الملف.", "success");
      setEditingFile(null);
      fetchFiles(selectedGroupId);
    } catch (err) {
      showToast?.(
        err.response?.data?.message || "تعذر تحديث الملف.",
        "error"
      );
    }
  }

  // ─── حذف ملف ─────────────────────────────────────────────────────
  async function handleDelete(file) {
    if (!window.confirm(`متأكد إنك بدك تحذف "${file.title}"؟`)) return;
    try {
      await api.delete(`/groups/${selectedGroupId}/files/${file.id}`);
      showToast?.("تم حذف الملف.", "success");
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
    } catch (err) {
      showToast?.(
        err.response?.data?.message || "تعذر حذف الملف.",
        "error"
      );
    }
  }

  // ─── تحميل ملف (blob عشان يمرر التوكن) ──────────────────────────
  async function handleDownload(file) {
    try {
      const res = await api.get(
        `/groups/${selectedGroupId}/files/${file.id}/stream`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = file.original_name || file.title;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast?.("تعذر تحميل الملف.", "error");
    }
  }

  // ─── معاينة فيديو ────────────────────────────────────────────────
  async function handlePreviewVideo(file) {
    setPreviewLoading(true);
    try {
      const res = await api.get(
        `/groups/${selectedGroupId}/files/${file.id}/stream`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      setVideoPreview({ url, name: file.title });
    } catch (err) {
      showToast?.("تعذر تشغيل الفيديو.", "error");
    } finally {
      setPreviewLoading(false);
    }
  }

  function closeVideoPreview() {
    if (videoPreview?.url) window.URL.revokeObjectURL(videoPreview.url);
    setVideoPreview(null);
  }

  const selectedGroup = groups.find((g) => g.id === selectedGroupId);

  return (
    <div className="p-6" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            الملفات والمحاضرات
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            ارفع الملفات والفيديوهات الخاصة بكل مجموعة ليطّلع عليها الطلاب
          </p>
        </div>
        {selectedGroupId && (
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-medium transition"
          >
            <Upload size={18} />
            رفع ملف جديد
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* قائمة المجموعات */}
        <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-gray-100 p-4 h-fit">
          <h2 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <FolderOpen size={18} />
            المجموعات
          </h2>
          {loadingGroups ? (
            <div className="flex justify-center py-6">
              <Loader2 className="animate-spin text-indigo-500" size={24} />
            </div>
          ) : groups.length === 0 ? (
            <p className="text-sm text-gray-400">لا توجد مجموعات بعد.</p>
          ) : (
            <ul className="space-y-1">
              {groups.map((g) => (
                <li key={g.id}>
                  <button
                    onClick={() => setSelectedGroupId(g.id)}
                    className={`w-full text-right px-3 py-2.5 rounded-xl text-sm transition ${
                      selectedGroupId === g.id
                        ? "bg-indigo-50 text-indigo-700 font-semibold"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {g.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ملفات المجموعة المختارة */}
        <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          {!selectedGroupId ? (
            <p className="text-gray-400 text-center py-10">
              اختر مجموعة من القائمة لعرض ملفاتها.
            </p>
          ) : (
            <>
              <h2 className="font-semibold text-gray-700 mb-4">
                ملفات مجموعة: {selectedGroup?.name}
              </h2>

              {loadingFiles ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="animate-spin text-indigo-500" size={28} />
                </div>
              ) : files.length === 0 ? (
                <p className="text-gray-400 text-center py-10">
                  لا توجد ملفات مرفوعة لهذه المجموعة بعد.
                </p>
              ) : (
                <div className="space-y-2">
                  {files.map((file) => {
                    const Icon = FILE_ICONS[file.file_type] || FileIcon;
                    return (
                      <div
                        key={file.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-lg shrink-0">
                            <Icon size={20} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-gray-800 truncate">
                              {file.title}
                            </p>
                            <p className="text-xs text-gray-400 truncate">
                              {file.original_name} · {formatBytes(file.file_size)}
                            </p>
                            {file.description && (
                              <p className="text-xs text-gray-500 mt-0.5 truncate">
                                {file.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {file.file_type === "video" && (
                            <button
                              onClick={() => handlePreviewVideo(file)}
                              disabled={previewLoading}
                              title="تشغيل"
                              className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition disabled:opacity-50"
                            >
                              <Play size={18} />
                            </button>
                          )}
                          <button
                            onClick={() => handleDownload(file)}
                            title="تحميل"
                            className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                          >
                            <Download size={18} />
                          </button>
                          <button
                            onClick={() => setEditingFile(file)}
                            title="تعديل"
                            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition"
                          >
                            <Pencil size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(file)}
                            title="حذف"
                            className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal: رفع ملف */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-gray-800">رفع ملف جديد</h3>
              <button
                onClick={() => !uploading && setShowUploadModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  العنوان
                </label>
                <input
                  name="title"
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  placeholder="مثال: محاضرة الفصل الأول"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  الوصف (اختياري)
                </label>
                <textarea
                  name="description"
                  rows={2}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  الترتيب (اختياري)
                </label>
                <input
                  name="sort_order"
                  type="number"
                  min="0"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  الملف (مستند أو فيديو)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  required
                  className="w-full text-sm"
                />
              </div>

              {uploading && (
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-indigo-600 h-2 rounded-full transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium transition flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      جارٍ الرفع...
                    </>
                  ) : (
                    "رفع الملف"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => !uploading && setShowUploadModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: تعديل ملف */}
      {editingFile && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-gray-800">تعديل الملف</h3>
              <button
                onClick={() => setEditingFile(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  العنوان
                </label>
                <input
                  name="title"
                  defaultValue={editingFile.title}
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  الوصف
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={editingFile.description || ""}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  الترتيب
                </label>
                <input
                  name="sort_order"
                  type="number"
                  min="0"
                  defaultValue={editingFile.sort_order || 0}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-medium transition"
                >
                  حفظ التعديلات
                </button>
                <button
                  type="button"
                  onClick={() => setEditingFile(null)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: معاينة فيديو */}
      {videoPreview && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-black rounded-2xl w-full max-w-3xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-gray-900">
              <p className="text-white text-sm font-medium truncate">
                {videoPreview.name}
              </p>
              <button
                onClick={closeVideoPreview}
                className="text-gray-300 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <video
              src={videoPreview.url}
              controls
              autoPlay
              className="w-full max-h-[75vh]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
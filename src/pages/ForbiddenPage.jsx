// src/pages/ForbiddenPage.jsx
import { useNavigate } from "react-router-dom";

export default function ForbiddenPage({ message = null }) {
  const navigate = useNavigate();

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <div className="text-6xl mb-4">🔒</div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
        غير مصرح لك بالوصول
      </h1>
      <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md">
        {message || "ليس لديك الصلاحية للقيام بهذه العملية. تواصل مع المدرس لتعديل صلاحياتك."}
      </p>
      <button
        onClick={() => navigate("/")}
        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition"
      >
        العودة للرئيسية
      </button>
    </div>
  );
}
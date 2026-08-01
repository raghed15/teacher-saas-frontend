import { useAuth } from "../context/AuthContext";

/**
 * استخدامه بأي صفحة:
 *
 * const { can, isTeacher, isAssistant, isFullAccess } = usePermissions();
 *
 * // إخفاء زر الحذف عن المساعد
 * {isFullAccess && <button onClick={handleDelete}>حذف</button>}
 *
 * // إظهار زر بس لو عنده صلاحية
 * {can("manage_students") && <button>إضافة طالب</button>}
 */
export function usePermissions() {
  const { user } = useAuth();

  const role = user?.role ?? null;
  const isTeacher   = role === "teacher";
  const isAdmin     = role === "admin";
  const isAssistant = role === "assistant";
  const isStudent   = role === "student";
  const isFullAccess = isTeacher || isAdmin;

  /**
   * هل المستخدم عنده هاي الصلاحية؟
   * المعلم/الأدمن: دايماً true
   * المساعد: يتحقق من user.permissions
   */
  const can = (permission) => {
    if (isFullAccess) return true;
    if (isAssistant) return Array.isArray(user?.permissions) && user.permissions.includes(permission);
    return false;
  };

  return {
    role,
    isTeacher,
    isAdmin,
    isAssistant,
    isStudent,
    isFullAccess,
    can,
    permissions: user?.permissions ?? null,
  };
}
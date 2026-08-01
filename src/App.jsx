import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import MainLayout from "./components/Layout/MainLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ForbiddenPage from "./pages/ForbiddenPage";
import StudentsList from "./pages/students/StudentsList";
import StudentDetail from "./pages/students/StudentDetail";
import CentersList from "./pages/centers/CentersList";
import EducationStagesList from "./pages/educationStages/EducationStagesList";
import GroupsList from "./pages/groups/GroupsList";
import GroupDetail from "./pages/groups/GroupDetail";
import AttendancePage from "./pages/attendance/AttendancePage";
import ExamsPage from "./pages/exams/ExamsPage";
import InvoicesPage from "./pages/invoices/InvoicesPage";
import AssistantsList from "./pages/assistants/AssistantsList";
import AssistantForm from "./pages/assistants/AssistantForm";
import ReportsHub from "./pages/reports/ReportsHub";
import ExamsReport from "./pages/reports/Examsreport";
import FinancialReport from "./pages/reports/Financialreport";
import StudentsReport from "./pages/reports/Studentsreport";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminTeachers from "./pages/admin/AdminTeachers";
import ExpensesPage from "./pages/financial/ExpensesPage";
import ProfilePage from "./pages/ProfilePage";
import MaterialsPage from "./pages/materials/MaterialsPage";
import StudentFilesPage from "./pages/StudentFilesPage";
import StudentExamsPage from "./pages/StudentExamsPage";
import StudentAttendancePage from "./pages/StudentAttendancePage";
import StudentInvoicesPage from "./pages/StudentInvoicesPage";
import StudentHomeworksPage from "./pages/StudentHomeworksPage";
import StudentCertificatesPage from "./pages/StudentCertificatesPage";
import CommunicationPage from "./pages/communication/CommunicationPage";
import WhatsappSettings from "./pages/communication/WhatsappSettings";
import HomeworksPage from "./pages/homeworks/HomeworksPage";
import PrintStudentCards from "./pages/print/PrintStudentCards";
import PrintCertificates from "./pages/print/PrintCertificates";
import SubscriptionSettings from "./pages/SubscriptionSettings";
import LandingPage from "./pages/LandingPage";

// ProtectedRoute: يمنع الوصول بدون تسجيل دخول، وينتظر authReady قبل القرار
function ProtectedRoute({ children }) {
  const { user, authReady } = useAuth();

  // انتظر حتى يكتمل التحقق من الـ token (مهم عند الرفرش)
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500 text-sm">جاري التحقق من الجلسة...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return children;
}

// SmartRoot: يفتح Landing Page للزوار، والـ Dashboard للمسجلين
function SmartRoot() {
  const { user, authReady } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;
  return <LandingPage />;
}

function RoleRoute({ children, roles = [], permission = null }) {
  const { user } = useAuth();
  const role = user?.role;

  if (roles.length > 0 && !roles.includes(role)) {
    return <ForbiddenPage message="هذه الصفحة غير متاحة لدورك الحالي." />;
  }

  if (role === "assistant" && permission) {
    const permissions = user?.permissions ?? [];
    if (!permissions.includes(permission)) {
      return (
        <ForbiddenPage message="ليس لديك صلاحية الوصول لهذه الصفحة. تواصل مع المدرس لتعديل صلاحياتك." />
      );
    }
  }

  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* الجذر: SmartRoot يوجه المسجلِ لـ /dashboard والزائر للـ Landing Page */}
          <Route path="/" element={<SmartRoot />} />

          {/* صفحات الدخول والتسجيل */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* كل صفحات التطبيق المحمية تحت /dashboard */}
          <Route path="/dashboard" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>

            {/* الرئيسية */}
            <Route index element={<Dashboard />} />

            {/* الطلاب */}
            <Route path="students" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="manage_students">
                <StudentsList />
              </RoleRoute>
            } />
            <Route path="students/:id" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="manage_students">
                <StudentDetail />
              </RoleRoute>
            } />

            {/* المجموعات */}
            <Route path="groups" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="manage_groups">
                <GroupsList />
              </RoleRoute>
            } />
            <Route path="groups/:id" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="manage_groups">
                <GroupDetail />
              </RoleRoute>
            } />

            {/* الحضور */}
            <Route path="attendance" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="mark_attendance">
                <AttendancePage />
              </RoleRoute>
            } />

            {/* الامتحانات */}
            <Route path="exams" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="manage_exams">
                <ExamsPage />
              </RoleRoute>
            } />

            {/* الفواتير والمصروفات */}
            <Route path="invoices" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="manage_invoices">
                <InvoicesPage />
              </RoleRoute>
            } />
            <Route path="expenses" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <ExpensesPage />
              </RoleRoute>
            } />

            {/* التقارير */}
            <Route path="reports" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="view_reports">
                <ReportsHub />
              </RoleRoute>
            } />
            <Route path="reports/exams" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="view_reports">
                <ExamsReport />
              </RoleRoute>
            } />
            <Route path="reports/financial" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="view_reports">
                <FinancialReport />
              </RoleRoute>
            } />
            <Route path="reports/students" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="view_reports">
                <StudentsReport />
              </RoleRoute>
            } />

            {/* المراكز */}
            <Route path="centers" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <CentersList />
              </RoleRoute>
            } />

            {/* الطباعة */}
            <Route path="print/student-cards" element={
              <RoleRoute roles={["teacher", "admin", "assistant"]} permission="manage_students">
                <PrintStudentCards />
              </RoleRoute>
            } />
            <Route path="print/certificates" element={
              <RoleRoute roles={["teacher", "admin", "assistant"]} permission="manage_students">
                <PrintCertificates />
              </RoleRoute>
            } />

            {/* المراحل التعليمية */}
            <Route path="education-stages" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <EducationStagesList />
              </RoleRoute>
            } />

            {/* الاشتراك */}
            <Route path="subscription" element={
              <RoleRoute roles={["teacher"]}>
                <SubscriptionSettings />
              </RoleRoute>
            } />

            {/* المساعدون */}
            <Route path="assistants" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <AssistantsList />
              </RoleRoute>
            } />
            <Route path="assistants/new" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <AssistantForm />
              </RoleRoute>
            } />
            <Route path="assistants/:id/edit" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <AssistantForm />
              </RoleRoute>
            } />

            {/* الأدمن */}
            <Route path="admin/overview" element={
              <RoleRoute roles={["admin"]}>
                <AdminOverview />
              </RoleRoute>
            } />
            <Route path="admin/teachers" element={
              <RoleRoute roles={["admin"]}>
                <AdminTeachers />
              </RoleRoute>
            } />

            {/* الملف الشخصي */}
            <Route path="profile" element={<ProfilePage />} />

            {/* المواد */}
            <Route path="materials" element={
              <RoleRoute roles={["teacher", "assistant", "admin"]} permission="manage_groups">
                <MaterialsPage />
              </RoleRoute>
            } />

            {/* التواصل */}
            <Route path="communication" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <CommunicationPage />
              </RoleRoute>
            } />

            {/* الواجبات */}
            <Route path="homeworks" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <HomeworksPage />
              </RoleRoute>
            } />

            {/* إعدادات الواتساب */}
            <Route path="whatsapp-settings" element={
              <RoleRoute roles={["teacher", "admin"]}>
                <WhatsappSettings />
              </RoleRoute>
            } />

            {/* ── صفحات الطالب ── */}
            <Route path="student/files" element={
              <RoleRoute roles={["student"]}>
                <StudentFilesPage />
              </RoleRoute>
            } />
            <Route path="student/exams" element={
              <RoleRoute roles={["student"]}>
                <StudentExamsPage />
              </RoleRoute>
            } />
            <Route path="student/attendance" element={
              <RoleRoute roles={["student"]}>
                <StudentAttendancePage />
              </RoleRoute>
            } />
            <Route path="student/invoices" element={
              <RoleRoute roles={["student"]}>
                <StudentInvoicesPage />
              </RoleRoute>
            } />
            <Route path="student/homeworks" element={
              <RoleRoute roles={["student"]}>
                <StudentHomeworksPage />
              </RoleRoute>
            } />
            <Route path="student/certificates" element={
              <RoleRoute roles={["student"]}>
                <StudentCertificatesPage />
              </RoleRoute>
            } />

            {/* 404 */}
            <Route path="*" element={<ForbiddenPage message="الصفحة التي تبحث عنها غير موجودة." />} />

          </Route>

          {/* أي مسار غير معروف تماماً خارج /dashboard */}
          <Route path="*" element={<ForbiddenPage message="الصفحة التي تبحث عنها غير موجودة." />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
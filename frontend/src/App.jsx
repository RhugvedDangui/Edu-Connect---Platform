import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';
import Dashboard from './pages/Dashboard';
import JoinClass from './pages/JoinClass';
import JoinedClasses from './pages/JoinedClasses';
import MyClassrooms from './pages/MyClassrooms';
import ManageClassroom from './pages/teacher/ManageClassroom';
import PendingRequests from './pages/teacher/PendingRequests';
import Login from './pages/auth/Login';
import AdminDashboard from './pages/admin/AdminDashboard';
import SubAdminDashboard from './pages/subadmin/SubAdminDashboard';
import SubjectDetail from './pages/SubjectDetail';
import LectureDetail from './pages/LectureDetail';
import PendingApproval from './pages/auth/PendingApproval';

function AppLayout() {
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-950 transition-colors">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar />
        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

function PrivateRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4 text-gray-400 text-sm">
        <div className="w-10 h-10 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin" />
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'pending_teacher') return <Navigate to="/pending-approval" replace />;
  return <Outlet />;
}

function PublicRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4 text-gray-400 text-sm">
        <div className="w-10 h-10 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin" />
        <p>Loading...</p>
      </div>
    );
  }

  if (user) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'sub_admin') return <Navigate to="/sub-admin" replace />;
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

function RoleHome() {
  const { user } = useAuth();
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (user?.role === 'sub_admin') return <Navigate to="/sub-admin" replace />;
  return <Dashboard />;
}

function App() {
  return (
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      <Route path="/pending-approval" element={<PendingApproval />} />

      <Route element={<PrivateRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<RoleHome />} />
          <Route path="/join-class" element={<JoinClass />} />
          <Route path="/joined-classes" element={<JoinedClasses />} />
          <Route path="/my-classrooms" element={<MyClassrooms />} />
          <Route path="/classroom/:id" element={<ManageClassroom />} />
          <Route path="/subject/:id" element={<SubjectDetail />} />
          <Route path="/lecture/:id" element={<LectureDetail />} />
          <Route path="/requests" element={<PendingRequests />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/sub-admin" element={<SubAdminDashboard />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

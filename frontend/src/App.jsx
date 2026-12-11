import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import ToastProvider from "./components/Toast";
import AdminDashboard from "./pages/AdminDashboard";
import AdminRegister from "./pages/AdminRegister";
import ComplaintDetail from "./pages/ComplaintDetail";
import ComplaintsPage from "./pages/ComplaintsPage";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import Login from "./pages/Login";
import NewComplaint from "./pages/NewComplaint";
import NotificationsPage from "./pages/NotificationsPage";
import Register from "./pages/Register";
import { basePath, session } from "./utils/format";

function ProtectedRoute({ children, role }) {
  const { token, role: userRole } = session();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (userRole !== role) {
    return <Navigate to={basePath(userRole)} replace />;
  }

  return children;
}

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin-register" element={<AdminRegister />} />

          <Route
            path="/employee"
            element={
              <ProtectedRoute role="EMPLOYEE">
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<EmployeeDashboard />} />
            <Route path="complaints" element={<ComplaintsPage />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="new" element={<NewComplaint />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>

          <Route
            path="/admin"
            element={
              <ProtectedRoute role="ADMIN">
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="complaints" element={<ComplaintsPage />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;

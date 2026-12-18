import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";

import Login from "./pages/Login";
import ManagerDashboard from "./pages/manager/ManagerDashboard";
import CreateReview from "./pages/manager/CreateReview";
import EmployeeDashboard from "./pages/employee/EmployeeDashboard";
import ManagerAIInsights from "./pages/manager/ManagerAIInsights";
import EmployeeAIInsights from "./pages/employee/EmployeeAIInsights";
import TeamAIInsights from "./pages/manager/TeamAIInsights";

import {
  getStoredUser,
  logoutDemoUser,
  type UserRole,
} from "./lib/demoAuth";

interface ProtectedRouteProps {
  role: UserRole;
  children: React.ReactNode;
}

function ProtectedRoute({
  role,
  children,
}: ProtectedRouteProps) {
  const user = getStoredUser();

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== role) {
    return (
      <Navigate
        to={user.role === "manager" ? "/manager" : "/employee"}
        replace
      />
    );
  }

  return <>{children}</>;
}

function Dashboard({ role }: { role: UserRole }) {
  const navigate = useNavigate();
  const user = getStoredUser();

  const handleLogout = () => {
    logoutDemoUser();
    navigate("/", { replace: true });
  };

  return (
    <div style={{ padding: 40 }}>
      <h1>
        {role === "manager"
          ? "Manager Dashboard"
          : "Employee Dashboard"}
      </h1>

      <h2>Welcome, {user?.name}</h2>

      <p>Email: {user?.email}</p>
      <p>Role: {user?.role}</p>

      <button onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route
          path="/manager"
          element={
            <ProtectedRoute role="manager">
              <ManagerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/manager/ai-insights"
          element={
            <ProtectedRoute role="manager">
              <ManagerAIInsights />
            </ProtectedRoute>
          }
        />

        <Route
          path="/manager/team-insights"
          element={
            <ProtectedRoute role="manager">
              <TeamAIInsights />
            </ProtectedRoute>
          }
        />

        <Route
          path="/employee"
          element={
            <ProtectedRoute role="employee">
              <EmployeeDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/employee/ai-growth"
          element={
            <ProtectedRoute role="employee">
              <EmployeeAIInsights />
            </ProtectedRoute>
          }
        />

        <Route
          path="/manager/reviews/new"
          element={
            <ProtectedRoute role="manager">
              <CreateReview />
            </ProtectedRoute>
          }
        />

        <Route
          path="/employee"
          element={
            <ProtectedRoute role="employee">
              <Dashboard role="employee" />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
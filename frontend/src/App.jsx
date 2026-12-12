import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/common/ProtectedRoute";
import { ToastProvider } from "./components/common/ToastProvider";
import { RealtimeProvider } from "./context/RealtimeContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Feed from "./pages/Feed";
import Network from "./pages/Network";
import Messages from "./pages/Messages";
import StudentProfile from "./pages/StudentProfile";
import AlumniProfile from "./pages/AlumniProfile";
import ProfileView from "./pages/ProfileView";
import NotificationsPage from "./pages/NotificationsPage";
import NotificationSettingsPage from "./pages/NotificationSettingsPage";
import PostDetailsPage from "./pages/PostDetailsPage";
import SecurityDevicesPage from "./pages/SecurityDevicesPage";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <ToastProvider>
      <RealtimeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Main Platform Views (Protected by 2-Hour Session) */}
            <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
            <Route path="/network" element={<ProtectedRoute><Network /></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/notifications/settings" element={<ProtectedRoute><NotificationSettingsPage /></ProtectedRoute>} />
            <Route path="/security" element={<ProtectedRoute><SecurityDevicesPage /></ProtectedRoute>} />
            <Route path="/posts/:postId" element={<ProtectedRoute><PostDetailsPage /></ProtectedRoute>} />

            {/* Super Admin Console */}
            <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />

            {/* Profiles */}
            <Route path="/student/profile" element={<ProtectedRoute><StudentProfile /></ProtectedRoute>} />
            <Route path="/alumni/profile" element={<ProtectedRoute><AlumniProfile /></ProtectedRoute>} />
            <Route path="/profile/:userId" element={<ProtectedRoute><ProfileView /></ProtectedRoute>} />
          </Routes>
        </BrowserRouter>
      </RealtimeProvider>
    </ToastProvider>
  );
}

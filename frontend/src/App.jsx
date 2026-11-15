import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Feed from "./pages/Feed";
import Network from "./pages/Network";
import StudentProfile from "./pages/StudentProfile";
import AlumniProfile from "./pages/AlumniProfile";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        
        {/* Main Platform Views */}
        <Route path="/feed" element={<Feed />} />
        <Route path="/network" element={<Network />} />

        {/* Super Admin Console */}
        <Route path="/admin" element={<AdminDashboard />} />

        {/* Post-Login Dynamic Role Profiles */}
        <Route path="/student/profile" element={<StudentProfile />} />
        <Route path="/alumni/profile" element={<AlumniProfile />} />
      </Routes>
    </BrowserRouter>
  );
}

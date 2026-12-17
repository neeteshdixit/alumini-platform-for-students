import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import FileUploadInput from "../common/FileUploadInput";
import PasswordInput from "../common/PasswordInput";
import { getValidAuthUser } from "../../utils/authSession";

export default function SignupForm() {
  const navigate = useNavigate();

  // 1. Multi-Field Form State
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    college: "IIT Kharagpur",
    role: "student", // "student", "alumni", "admin"
    // Student specific fields:
    rollNumber: "",
    branch: "Computer Science",
    // Alumni specific fields:
    company: "",
    designation: "",
    batch: "2020 - 2024",
    batchStart: "2020",
    batchEnd: "2024",
    verificationDocumentUrl: "",
  });

  const [step, setStep] = useState("form"); // "form" | "verify-otp"
  const [otp, setOtp] = useState("");
  const [colleges, setColleges] = useState([]);
  const [showCollegeRequestModal, setShowCollegeRequestModal] = useState(false);
  const [newCollegeName, setNewCollegeName] = useState("");
  const [newCollegeState, setNewCollegeState] = useState("");
  const [collegeRequestStatus, setCollegeRequestStatus] = useState("");

  const [adminExists, setAdminExists] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    // Auto-skip if user already has a valid 2-hour session
    const activeUser = getValidAuthUser();
    if (activeUser) {
      navigate(activeUser.role === "ADMIN" ? "/admin" : "/feed", { replace: true });
      return;
    }

    // 1. Check if Super Admin is already claimed
    fetch("http://localhost:8080/api/admin/status")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setAdminExists(data.data);
        }
      })
      .catch(() => {});

    // 2. Load approved colleges directory
    fetch("http://localhost:8080/api/colleges")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data && data.data.length > 0) {
          setColleges(data.data);
          setFormData((prev) => ({ ...prev, college: data.data[0].name }));
        }
      })
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleRequestCollegeSubmit = async (e) => {
    e.preventDefault();
    if (!newCollegeName.trim()) return;

    try {
      const res = await fetch("http://localhost:8080/api/colleges/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collegeName: newCollegeName.trim(),
          state: newCollegeState.trim() || "India",
          requesterName: formData.fullName || "Prospective User",
          requesterEmail: formData.email || "",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setCollegeRequestStatus("✓ Request sent! Admin will review and add your college.");
        setTimeout(() => {
          setShowCollegeRequestModal(false);
          setCollegeRequestStatus("");
          setNewCollegeName("");
          setNewCollegeState("");
        }, 2000);
      } else {
        setCollegeRequestStatus("⚠️ " + (data.message || "Failed to submit request."));
      }
    } catch (err) {
      setCollegeRequestStatus("⚠️ Backend connection failed.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (formData.password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match. Please re-enter carefully.");
      return;
    }

    setIsLoading(true);

    // Automatically format batch range: e.g. "2020 - 2024"
    const { confirmPassword, ...submitFields } = formData;
    const payload = {
      ...submitFields,
      batch: `${formData.batchStart || "2020"} - ${formData.batchEnd || "2024"}`,
    };

    try {
      const response = await fetch("http://localhost:8080/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setSuccessMessage(result.message || "Verification OTP sent to your email!");
        setStep("verify-otp");
      } else {
        setErrorMessage(result.message || "Registration failed. Please check your details.");
      }
    } catch (err) {
      setErrorMessage("Could not connect to Spring Boot backend. Please ensure backend is running on port 8080.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim()) return;

    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch("http://localhost:8080/api/auth/verify-signup-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim(),
          otp: otp.trim(),
        }),
      });
      const result = await response.json();

      if (response.ok && result.success) {
        setSuccessMessage("🎉 Email verified! Account activated. Redirecting to Sign In...");
        setTimeout(() => {
          navigate("/login");
        }, 1500);
      } else {
        setErrorMessage(result.message || "Invalid OTP. Please check your email.");
      }
    } catch (err) {
      setErrorMessage("Could not connect to Spring Boot backend.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await fetch("http://localhost:8080/api/auth/resend-signup-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMessage(data.message || "New OTP sent!");
      } else {
        setErrorMessage(data.message || "Failed to resend OTP.");
      }
    } catch (err) {
      setErrorMessage("Backend connection failed.");
    }
  };

  return (
    <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12 overflow-y-auto max-h-screen">
      <div className="max-w-md w-full mx-auto space-y-6">
        
        {/* Header */}
        <div>
          <div className="lg:hidden mb-4">
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="text-2xl">🎓</span>
              <span className="text-xl font-bold text-slate-900">
                Alumni<span className="text-blue-600">Connect</span>
              </span>
            </Link>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Create an Account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Join your institutional alumni network today.
          </p>
        </div>

        {/* Feedback Banners */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            ⚠️ {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {successMessage}
          </div>
        )}

        {step === "verify-otp" ? (
          <form onSubmit={handleVerifyOtp} className="space-y-5 bg-slate-50 p-6 rounded-2xl border border-slate-200">
            <div className="text-center space-y-1">
              <span className="text-3xl block">📧</span>
              <h2 className="text-lg font-extrabold text-slate-900">Verify Your Email</h2>
              <p className="text-xs text-slate-600">
                Enter the 6-digit OTP sent to <strong className="text-blue-700">{formData.email}</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                6-Digit Verification OTP
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="e.g. 482910"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-center font-mono text-lg tracking-[0.4em] focus:border-blue-600 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-sm shadow-md transition-all cursor-pointer"
            >
              {isLoading ? "Verifying..." : "Verify Email & Activate Account ✓"}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setStep("form")}
                className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
              >
                ← Edit Signup Details
              </button>
              <button
                type="button"
                onClick={handleResendOtp}
                className="text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
              >
                Resend OTP
              </button>
            </div>
          </form>
        ) : (
          <>
        {/* Role Toggle Switch */}
        <div className="bg-slate-100 p-1.5 rounded-xl grid grid-cols-3 gap-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setFormData({ ...formData, role: "student" })}
            className={`py-2 rounded-lg transition-all text-center cursor-pointer ${
              formData.role === "student"
                ? "bg-white text-blue-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            🎓 Student
          </button>

          <button
            type="button"
            onClick={() => setFormData({ ...formData, role: "alumni" })}
            className={`py-2 rounded-lg transition-all text-center cursor-pointer ${
              formData.role === "alumni"
                ? "bg-white text-blue-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            💼 Alumni
          </button>

          <button
            type="button"
            disabled={adminExists}
            onClick={() => {
              if (!adminExists) setFormData({ ...formData, role: "admin" });
            }}
            title={adminExists ? "Super Admin account is already claimed." : "Register as initial Super Admin"}
            className={`py-2 rounded-lg transition-all text-center ${
              adminExists
                ? "text-slate-400 bg-slate-200/50 cursor-not-allowed line-through"
                : formData.role === "admin"
                ? "bg-purple-900 text-white shadow-sm cursor-pointer"
                : "text-purple-700 hover:text-purple-900 cursor-pointer"
            }`}
          >
            {adminExists ? "🛡️ Admin 🔒" : "🛡️ Super Admin"}
          </button>
        </div>

        {adminExists && (
          <p className="text-[11px] text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 text-center font-medium">
            🔒 Super Admin account is already claimed. Only 1 Admin is allowed.
          </p>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              name="fullName"
              required
              value={formData.fullName}
              onChange={handleChange}
              placeholder="e.g. Rohan Sharma"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 text-slate-900 text-sm outline-none transition-all"
            />
          </div>

          {/* College Dropdown Selection + Request College Link */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Select Your College / University
              </label>
              <button
                type="button"
                onClick={() => setShowCollegeRequestModal(true)}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer underline"
              >
                + Not Listed? Request College
              </button>
            </div>

            <select
              name="college"
              value={formData.college}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 text-slate-900 text-sm outline-none bg-white transition-all"
            >
              {colleges.map((col) => (
                <option key={col.id} value={col.name}>
                  {col.name} {col.state ? `(${col.state})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Batch Duration (Start Year - End Year) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Batch Start Year
              </label>
              <input
                type="text"
                name="batchStart"
                required
                value={formData.batchStart}
                onChange={handleChange}
                placeholder="e.g. 2020"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Batch End Year (Graduation)
              </label>
              <input
                type="text"
                name="batchEnd"
                required
                value={formData.batchEnd}
                onChange={handleChange}
                placeholder="e.g. 2024"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 outline-none text-sm"
              />
            </div>
          </div>

          {/* Conditional Role Fields */}
          {formData.role === "student" ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Roll Number
                </label>
                <input
                  type="text"
                  name="rollNumber"
                  required
                  value={formData.rollNumber}
                  onChange={handleChange}
                  placeholder="0101CS211045"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 text-slate-900 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Branch
                </label>
                <input
                  type="text"
                  name="branch"
                  value={formData.branch}
                  onChange={handleChange}
                  placeholder="Computer Science"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 text-slate-900 text-sm outline-none bg-white"
                />
              </div>
            </div>
          ) : formData.role === "alumni" ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Department / Branch
                </label>
                <input
                  type="text"
                  name="branch"
                  list="alumni-dept-options"
                  value={formData.branch}
                  onChange={handleChange}
                  placeholder="e.g. Computer Science"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 text-slate-900 text-sm outline-none bg-white"
                />
                <datalist id="alumni-dept-options">
                  <option value="Computer Science" />
                  <option value="Information Technology" />
                  <option value="Electronics and Communication" />
                  <option value="Mechanical Engineering" />
                  <option value="Civil Engineering" />
                  <option value="Electrical Engineering" />
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Current Company
                  </label>
                  <input
                    type="text"
                    name="company"
                    required
                    value={formData.company}
                    onChange={handleChange}
                    placeholder="e.g. Microsoft"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Designation
                  </label>
                  <input
                    type="text"
                    name="designation"
                    required
                    value={formData.designation}
                    onChange={handleChange}
                    placeholder="e.g. SDE-2"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 text-sm outline-none"
                  />
                </div>
              </div>

              {/* Alumni Proof Upload */}
              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200">
                <p className="text-xs font-bold text-amber-900 mb-1">
                  🎓 Upload Degree / Provisional Proof
                </p>
                <p className="text-[11px] text-amber-700 mb-2">
                  Admin will inspect this document to grant your "Verified Alumnus" status badge.
                </p>
                <FileUploadInput
                  value={formData.verificationDocumentUrl}
                  onChange={(url) => setFormData({ ...formData, verificationDocumentUrl: url })}
                  placeholder="Paste URL or upload PDF/photo proof"
                  label=""
                />
              </div>
            </>
          ) : null}

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="e.g. rohan@alumni.org"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 text-sm outline-none transition-all"
            />
          </div>

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Password (Min 6 Chars)
              </label>
              <PasswordInput
                name="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 text-sm outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Confirm Password
              </label>
              <PasswordInput
                name="confirmPassword"
                required
                minLength={6}
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                className="px-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 text-sm outline-none transition-all"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-blue-900 hover:bg-blue-800 active:scale-98 text-white font-semibold rounded-xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {isLoading ? <span>Registering...</span> : <span>Complete Registration →</span>}
          </button>

        </form>
          </>
        )}

        <div className="pt-4 border-t border-slate-200 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700 transition-colors">
            Sign In Here
          </Link>
        </div>

      </div>

      {/* College Addition Request Modal */}
      {showCollegeRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">
                🏛️ Request New College / University
              </h3>
              <button
                type="button"
                onClick={() => setShowCollegeRequestModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              If your institution is not listed, enter its details below. The <strong>Super Admin</strong> will review and add it to the active directory!
            </p>

            {collegeRequestStatus && (
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-800 text-xs font-semibold">
                {collegeRequestStatus}
              </div>
            )}

            <form onSubmit={handleRequestCollegeSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">College Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Harcourt Butler Technical University (HBTU)"
                  value={newCollegeName}
                  onChange={(e) => setNewCollegeName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">State / Region</label>
                <input
                  type="text"
                  placeholder="e.g. Uttar Pradesh"
                  value={newCollegeState}
                  onChange={(e) => setNewCollegeState(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:border-blue-600 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCollegeRequestModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Submit Request →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

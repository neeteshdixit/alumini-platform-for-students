import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import ForgotPasswordModal from "./ForgotPasswordModal";
import { getValidAuthUser, saveAuthSession } from "../../utils/authSession";

export default function LoginForm() {
  const navigate = useNavigate();

  // 1. State Management
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    role: "student", // "student" ya "alumni"
  });

  const [step, setStep] = useState("credentials"); // "credentials" | "login-otp" | "signup-otp"
  const [otp, setOtp] = useState("");
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Auto-skip login if user already logged in within last 2 hours
  useEffect(() => {
    const activeUser = getValidAuthUser();
    if (activeUser) {
      navigate(activeUser.role === "ADMIN" ? "/admin" : "/feed", { replace: true });
    }
  }, [navigate]);

  // 2. Universal Input Change Handler
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // 3. Step 1: Verify Password & Trigger Registered Email OTP
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch("http://localhost:8080/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          role: formData.role,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        const loginData = result.data || {};
        if (loginData.emailVerificationRequired) {
          setSuccessMessage(result.message || "Please verify your email OTP first.");
          setStep("signup-otp");
        } else if (loginData.otpRequired) {
          setSuccessMessage(result.message || "Enter the 6-digit OTP sent to your registered email.");
          setStep("login-otp");
        }
      } else {
        setErrorMessage(result.message || "Invalid credentials.");
      }
    } catch (err) {
      setErrorMessage("Could not connect to backend server. Make sure Spring Boot is running on port 8080.");
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Step 2: Verify Login OTP (Grants 2-Hour Active Session)
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim()) return;

    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    const endpoint = step === "signup-otp"
      ? "http://localhost:8080/api/auth/verify-signup-otp"
      : "http://localhost:8080/api/auth/verify-login-otp";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim(),
          otp: otp.trim(),
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        if (step === "signup-otp") {
          setSuccessMessage("✓ Email verified! Now enter your password again or wait for Login OTP...");
          setOtp("");
          setStep("credentials");
          return;
        }

        // Save user & 2-hour session token + expiry in localStorage
        saveAuthSession(result.data);
        setSuccessMessage(`🎉 Verified! You stay signed in for 2 hours. Redirecting...`);

        setTimeout(() => {
          if (result.data.role === "ADMIN") {
            navigate("/admin");
          } else {
            navigate("/feed");
          }
        }, 900);
      } else {
        setErrorMessage(result.message || "Invalid OTP code.");
      }
    } catch (err) {
      setErrorMessage("Could not connect to backend server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12">
      <div className="max-w-md w-full mx-auto space-y-8">
        
        {/* Header */}
        <div>
          {/* Mobile Only Logo */}
          <div className="lg:hidden mb-6">
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="text-2xl">🎓</span>
              <span className="text-xl font-bold text-slate-900">
                Alumni<span className="text-blue-600">Connect</span>
              </span>
            </Link>
          </div>

          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {step === "credentials" ? "Sign In" : "Two-Step Email Verification"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {step === "credentials"
              ? "Enter your credentials — we'll send a verification OTP to your registered email."
              : "Sessions remain active for 2 hours without needing to sign in again."}
          </p>
        </div>

        {/* Feedback Alert Banners */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            ⚠️ {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {successMessage}
          </div>
        )}

        {step === "credentials" ? (
          <>
            {/* Role Toggle Switch */}
            <div className="bg-slate-100 p-1.5 rounded-xl grid grid-cols-2 gap-1 text-sm font-semibold">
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
                💼 Alumni Mentor
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Field */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  {formData.role === "student" ? "Registered College Email" : "Registered Work / Personal Email"}
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={
                    formData.role === "student"
                      ? "e.g. rohan@rgpv.ac.in"
                      : "e.g. ayush@microsoft.com"
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-all"
                />
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 text-slate-900 text-sm outline-none transition-all"
                />
              </div>

              {/* 2-Hour Session Notice */}
              <div className="flex items-center gap-2 text-xs text-slate-600 font-medium bg-blue-50/70 p-3 rounded-xl border border-blue-100">
                <span>⏱️</span>
                <span>Once verified with OTP, your login stays active for <strong>2 hours</strong> automatically.</span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 bg-blue-900 hover:bg-blue-800 active:scale-98 text-white font-semibold rounded-xl text-sm shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <span>Checking Password & Sending OTP...</span>
                ) : (
                  <span>Continue & Send Login OTP →</span>
                )}
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-5 bg-slate-50 p-6 rounded-2xl border border-slate-200">
            <div className="text-center space-y-1">
              <span className="text-3xl block">🔐</span>
              <h2 className="text-lg font-extrabold text-slate-900">
                {step === "signup-otp" ? "Verify Email Address" : "Enter Login OTP"}
              </h2>
              <p className="text-xs text-slate-600">
                6-digit code sent to <strong className="text-blue-700">{formData.email}</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                6-Digit OTP Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="e.g. 123456"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-center font-mono text-lg tracking-[0.4em] focus:border-blue-600 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-sm shadow-md transition-all cursor-pointer"
            >
              {isLoading ? "Verifying OTP..." : step === "signup-otp" ? "Verify Email ✓" : "Verify OTP & Sign In (2h Session) →"}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep("credentials");
                  setOtp("");
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
                className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
              >
                ← Back to Password
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {/* Link to Signup Page */}
        <div className="pt-4 border-t border-slate-200 text-center text-sm text-slate-600">
          Don't have an institutional account yet?{" "}
          <Link to="/signup" className="font-semibold text-blue-600 hover:text-blue-700 transition-colors">
            Join Your College (Sign Up)
          </Link>
        </div>

        {/* Back to Home */}
        <div className="text-center">
          <Link to="/" className="text-xs text-slate-400 hover:text-slate-600 transition-colors">
            ← Back to Home
          </Link>
        </div>

      </div>

      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        initialEmail={formData.email}
      />
    </div>
  );
}

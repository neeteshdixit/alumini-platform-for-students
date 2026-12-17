import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import ConfirmModal from "../components/common/ConfirmModal";
import DeleteAccountModal from "../components/common/DeleteAccountModal";
import { useToast } from "../components/common/ToastProvider";
import {
  clearAuthSession,
  getDeviceInfo,
  getRemainingSessionLabel,
  isRememberMeEnabled,
} from "../utils/authSession";

export default function SecurityDevicesPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");
  const { deviceId } = getDeviceInfo();

  const [devices, setDevices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [confirmDevice, setConfirmDevice] = useState(null);
  const [confirmLogoutAllOpen, setConfirmLogoutAllOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const loadDevices = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(
        `http://localhost:8080/api/auth/devices?userId=${user.id}&deviceId=${encodeURIComponent(deviceId)}`,
        { credentials: "include" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setDevices(data.data || []);
      }
    } catch (err) {
      showToast("Could not load trusted devices.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, deviceId, showToast]);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  const handleRemoveDevice = async (deviceRecordId) => {
    try {
      const res = await fetch(
        `http://localhost:8080/api/auth/devices/${deviceRecordId}?userId=${user.id}&currentDeviceId=${encodeURIComponent(deviceId)}`,
        { method: "DELETE", credentials: "include" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, "success");
        if (data.data?.revokedCurrent) {
          clearAuthSession();
          navigate("/login");
          return;
        }
        setDevices((prev) => prev.filter((d) => d.id !== deviceRecordId));
      } else {
        showToast(data.message || "Could not remove device.", "error");
      }
    } catch (err) {
      showToast("Backend connection failed.", "error");
    }
  };

  const handleLogoutAll = async () => {
    setConfirmLogoutAllOpen(false);
    try {
      const res = await fetch(`http://localhost:8080/api/auth/logout-all?userId=${user.id}`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        clearAuthSession();
        showToast("Logged out from all devices.", "info");
        navigate("/login");
      } else {
        showToast(data.message || "Failed to log out from all devices.", "error");
      }
    } catch (err) {
      showToast("Backend connection failed.", "error");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">🛡️ Security & Trusted Devices</h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage devices that can sign in without repeated OTP verification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmLogoutAllOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
          >
            🚪 Log Out From All Devices
          </button>
        </div>

        {/* Active Session Status Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 font-bold uppercase block mb-1">Account Email</span>
            <p className="font-bold text-slate-900 truncate">{user.email}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 font-bold uppercase block mb-1">Remember Me Status</span>
            <p className="font-bold text-emerald-700">
              {isRememberMeEnabled() ? "✓ Enabled (Persistent Cookie)" : "Session Only (Until Browser Closes)"}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 font-bold uppercase block mb-1">Session Window</span>
            <p className="font-bold text-blue-700">{getRemainingSessionLabel() || "JWT Auto-Refresh Active"}</p>
          </div>
        </div>

        {/* Trusted Devices List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Trusted Devices ({devices.length})
              </h2>
              <p className="text-xs text-slate-400">
                Logging out normally preserves trust on this device; removing a device forces OTP on its next login.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading trusted devices...</div>
            ) : devices.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <span className="text-3xl block">💻</span>
                <p className="text-sm font-bold text-slate-700">No trusted devices saved yet</p>
                <p className="text-xs text-slate-400">
                  Enable "Remember this device" when signing in with OTP to trust your browser.
                </p>
              </div>
            ) : (
              devices.map((d) => (
                <div key={d.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center text-xl shrink-0">
                      💻
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{d.deviceName}</h3>
                        {d.currentDevice && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            This Device
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        IP: {d.ipAddress} • Last active: {d.lastUsedAt ? new Date(d.lastUsedAt).toLocaleString() : "N/A"}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Trusted until: {d.trustedExpiresAt ? new Date(d.trustedExpiresAt).toLocaleDateString() : "N/A"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmDevice(d)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-200 hover:border-red-200 text-xs font-bold cursor-pointer self-start sm:self-center"
                  >
                    Remove Device
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Danger Zone: Self Account Deletion */}
        <div className="bg-white rounded-2xl border border-red-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-red-700">⚠️ Danger Zone — Delete Account</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Permanently delete your account, profile, posts, connections, and messages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeleteModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-300 text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            🗑️ Delete My Account
          </button>
        </div>
      </main>

      <ConfirmModal
        isOpen={!!confirmDevice}
        title="Remove Trusted Device"
        message={`Remove "${confirmDevice?.deviceName}"? This will revoke its active session and require OTP verification on its next login.`}
        confirmLabel="Remove Device"
        onConfirm={() => {
          const targetId = confirmDevice?.id;
          setConfirmDevice(null);
          if (targetId) handleRemoveDevice(targetId);
        }}
        onCancel={() => setConfirmDevice(null)}
      />

      <ConfirmModal
        isOpen={confirmLogoutAllOpen}
        title="Log Out From All Devices"
        message="This will immediately revoke all active sessions and all trusted devices across every browser. You will need to verify OTP again when logging in."
        confirmLabel="Log Out Everywhere"
        onConfirm={handleLogoutAll}
        onCancel={() => setConfirmLogoutAllOpen(false)}
      />

      <DeleteAccountModal
        isOpen={deleteModalOpen}
        user={user}
        onClose={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}

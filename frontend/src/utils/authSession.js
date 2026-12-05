// 2-Hour Persistent Auth Session Manager
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export function saveAuthSession(userData) {
  if (!userData) return;
  const expiresAt = userData.sessionExpiresAt || Date.now() + TWO_HOURS_MS;
  localStorage.setItem("authUser", JSON.stringify(userData));
  localStorage.setItem("authSessionExpiresAt", String(expiresAt));
  if (userData.sessionToken) {
    localStorage.setItem("authSessionToken", userData.sessionToken);
  }
}

export function getValidAuthUser() {
  try {
    const rawUser = localStorage.getItem("authUser");
    const rawExpiry = localStorage.getItem("authSessionExpiresAt");
    if (!rawUser || !rawExpiry) {
      return null;
    }

    const expiresAt = Number(rawExpiry);
    if (!expiresAt || Date.now() >= expiresAt) {
      clearAuthSession();
      return null;
    }

    const user = JSON.parse(rawUser);
    if (!user || !user.id) {
      clearAuthSession();
      return null;
    }
    return user;
  } catch (err) {
    clearAuthSession();
    return null;
  }
}

export function getSessionToken() {
  return localStorage.getItem("authSessionToken") || "";
}

export function getRemainingSessionLabel() {
  const rawExpiry = localStorage.getItem("authSessionExpiresAt");
  if (!rawExpiry) return "";
  const remainingMs = Number(rawExpiry) - Date.now();
  if (remainingMs <= 0) return "Expired";
  const totalMins = Math.ceil(remainingMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export function clearAuthSession() {
  localStorage.removeItem("authUser");
  localStorage.removeItem("authSessionExpiresAt");
  localStorage.removeItem("authSessionToken");
}

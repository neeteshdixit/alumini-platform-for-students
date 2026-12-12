const DEVICE_ID_KEY = "ac_device_id";
const AUTH_USER_KEY = "authUser";
const ACCESS_TOKEN_KEY = "authAccessToken";
const ACCESS_EXPIRES_KEY = "authAccessTokenExpiresAt";
const SESSION_EXPIRES_KEY = "authSessionExpiresAt";
const SESSION_TOKEN_KEY = "authSessionToken";
const REMEMBER_ME_KEY = "authRememberMe";
const TAB_ALIVE_KEY = "ac_tab_session_alive";

let refreshPromise = null;

export function getDeviceInfo() {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }

  const ua = navigator.userAgent || "";
  let browser = "Browser";
  if (ua.includes("Edg")) browser = "Edge";
  else if (ua.includes("Chrome")) browser = "Chrome";
  else if (ua.includes("Firefox")) browser = "Firefox";
  else if (ua.includes("Safari")) browser = "Safari";

  let os = "Device";
  if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Mac")) os = "macOS";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
  else if (ua.includes("Linux")) os = "Linux";

  return { deviceId, deviceName: `${browser} on ${os}` };
}

export function saveAuthSession(userData, rememberMeOverride = null) {
  if (!userData) return;
  const rememberMe =
    rememberMeOverride !== null
      ? Boolean(rememberMeOverride)
      : userData.rememberMe !== undefined
      ? Boolean(userData.rememberMe)
      : localStorage.getItem(REMEMBER_ME_KEY) === "true";

  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userData));
  localStorage.setItem(REMEMBER_ME_KEY, String(rememberMe));
  sessionStorage.setItem(TAB_ALIVE_KEY, "1");

  if (userData.accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, userData.accessToken);
  }
  if (userData.accessTokenExpiresAt) {
    localStorage.setItem(ACCESS_EXPIRES_KEY, String(userData.accessTokenExpiresAt));
  }
  if (userData.sessionToken) {
    localStorage.setItem(SESSION_TOKEN_KEY, userData.sessionToken);
  }
  const sessionExpiresAt = userData.sessionExpiresAt || Date.now() + 12 * 60 * 60 * 1000;
  localStorage.setItem(SESSION_EXPIRES_KEY, String(sessionExpiresAt));
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY) || "";
}

export function getSessionToken() {
  return localStorage.getItem(SESSION_TOKEN_KEY) || "";
}

export function isRememberMeEnabled() {
  return localStorage.getItem(REMEMBER_ME_KEY) === "true";
}

export function isAccessTokenExpiringSoon(bufferMs = 60_000) {
  const token = getAccessToken();
  const exp = Number(localStorage.getItem(ACCESS_EXPIRES_KEY) || 0);
  if (!token || !exp) return true;
  return Date.now() >= exp - bufferMs;
}

export function getValidAuthUser() {
  try {
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    if (!rawUser) return null;

    const rememberMe = isRememberMeEnabled();
    const tabAlive = sessionStorage.getItem(TAB_ALIVE_KEY) === "1";

    // If Remember Me was NOT enabled and browser was closed/reopened, tabAlive is gone
    if (!rememberMe && !tabAlive) {
      return null;
    }

    const user = JSON.parse(rawUser);
    if (!user || !user.id) {
      clearAuthSession();
      return null;
    }

    const rawExpiry = localStorage.getItem(SESSION_EXPIRES_KEY);
    if (rawExpiry && Date.now() >= Number(rawExpiry)) {
      return null;
    }

    return user;
  } catch (err) {
    clearAuthSession();
    return null;
  }
}

export async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const { deviceId } = getDeviceInfo();
  refreshPromise = (async () => {
    try {
      const res = await fetch("http://localhost:8080/api/auth/refresh", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        saveAuthSession(data.data, data.data.rememberMe);
        return data.data;
      }
      clearAuthSession();
      return null;
    } catch (err) {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function ensureValidSession() {
  const localUser = getValidAuthUser();
  if (localUser && !isAccessTokenExpiringSoon(30_000)) {
    return localUser;
  }

  // Try refreshing with HttpOnly refresh cookie (handles expired JWT OR reopened browser with Remember Me)
  const refreshed = await refreshAccessToken();
  if (refreshed) {
    return refreshed;
  }

  // Fallback to legacy session check if backend briefly doesn't have cookie yet
  if (localUser && getSessionToken()) {
    try {
      const res = await fetch(
        `http://localhost:8080/api/auth/session?userId=${localUser.id}&token=${encodeURIComponent(getSessionToken())}`,
        { credentials: "include" }
      );
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        saveAuthSession(data.data);
        return data.data;
      }
    } catch (err) {
      return localUser;
    }
  }

  clearAuthSession();
  return null;
}

export function getRemainingSessionLabel() {
  const rawExpiry = localStorage.getItem(SESSION_EXPIRES_KEY);
  if (!rawExpiry) return "";
  const remainingMs = Number(rawExpiry) - Date.now();
  if (remainingMs <= 0) return "Expired";
  const totalMins = Math.ceil(remainingMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  if (days >= 1) return `${days}d trusted`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_USER_KEY);
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(ACCESS_EXPIRES_KEY);
  localStorage.removeItem(SESSION_EXPIRES_KEY);
  localStorage.removeItem(SESSION_TOKEN_KEY);
  localStorage.removeItem(REMEMBER_ME_KEY);
  sessionStorage.removeItem(TAB_ALIVE_KEY);
}

import Cookies from "js-cookie";

export const TOKEN_COOKIE_KEY = "token";
export const LOGOUT_EVENT_KEY = "finhub_logout_at";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "https://fin-hub.onrender.com"
).replace(/\/$/, "");

export const getCookieOptions = () => ({
  expires: 1,
  sameSite: "Lax",
  secure: window.location.protocol === "https:",
  path: "/",
});

export const getAuthToken = () => Cookies.get(TOKEN_COOKIE_KEY) || null;

export const setAuthToken = (token) => {
  if (!token) return;
  Cookies.set(TOKEN_COOKIE_KEY, token, getCookieOptions());
};

export const clearAuthToken = () => {
  Cookies.remove(TOKEN_COOKIE_KEY, { path: "/" });
  try {
    sessionStorage.removeItem("marketData");
    sessionStorage.removeItem("marketDataTimestamp");
  } catch {
    // Ignore storage access errors
  }
};

export const broadcastLogout = () => {
  try {
    localStorage.setItem(LOGOUT_EVENT_KEY, Date.now().toString());
  } catch {
    // Ignore storage access errors
  }
};

export const parseJsonSafe = async (response) => {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return null;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
};

/**
 * Verify the stored JWT against the backend session endpoint.
 * Returns { valid: true, user } when authenticated, or { valid: false } on 401/missing token.
 * Distinguishes network failures ({ valid: false, networkError: true }) from revoked/invalid tokens.
 */
export const verifySession = async (signal) => {
  const token = getAuthToken();
  if (!token) {
    return { valid: false, networkError: false };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal,
    });

    const data = await parseJsonSafe(response);

    if (response.ok && data?.success && data?.user) {
      return { valid: true, user: data.user, networkError: false };
    }

    if (response.status === 401 || response.status === 403) {
      clearAuthToken();
      return { valid: false, networkError: false };
    }

    return { valid: false, networkError: true };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { valid: false, aborted: true, networkError: false };
    }
    return { valid: false, networkError: true };
  }
};

/**
 * Terminate the session on the backend (revoking active JWTs) and clear local auth state.
 */
export const logoutSession = async () => {
  const token = getAuthToken();
  try {
    if (token) {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  } catch {
    // Always clear client session state even if network is unreachable
  } finally {
    clearAuthToken();
    broadcastLogout();
  }
};

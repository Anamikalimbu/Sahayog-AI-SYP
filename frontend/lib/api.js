/**
 * Authenticated API client for Sahayog AI
 * Handles httpOnly cookies, CSRF double-submit tokens, and silent 401 token refresh.
 */

function getCookie(name) {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^|;\\s*)(" + name + ")=([^;]*)"));
  return match ? decodeURIComponent(match[3]) : null;
}

let isRefreshing = false;
let refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
  refreshSubscribers.push(cb);
}

function onRefreshed() {
  refreshSubscribers.forEach((cb) => cb());
  refreshSubscribers = [];
}

export async function apiClient(endpoint, options = {}) {
  const url = endpoint.startsWith("http") ? endpoint : endpoint;
  const method = (options.method || "GET").toUpperCase();

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  // Add CSRF token for state-changing requests
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrfToken = getCookie("csrf_token");
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
  }

  const config = {
    ...options,
    method,
    headers,
    credentials: "include", // Send httpOnly cookies
  };

  try {
    const response = await fetch(url, config);

    // Silent 401 token refresh handling (exempting auth endpoints)
    if (
      response.status === 401 &&
      !options._isRetry &&
      !endpoint.includes("/auth/login") &&
      !endpoint.includes("/auth/refresh") &&
      !endpoint.includes("/auth/register")
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh(async () => {
            try {
              resolve(await apiClient(endpoint, { ...options, _isRetry: true }));
            } catch (err) {
              reject(err);
            }
          });
        });
      }

      isRefreshing = true;

      try {
        const refreshRes = await fetch("/api/v1/auth/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });

        if (refreshRes.ok) {
          isRefreshing = false;
          onRefreshed();
          return await apiClient(endpoint, { ...options, _isRetry: true });
        } else {
          isRefreshing = false;
          const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
          const isProtectedPage = ["/admin", "/coordinator", "/volunteer", "/citizen", "/profile"].some((p) =>
            currentPath.startsWith(p)
          );
          if (isProtectedPage && !currentPath.startsWith("/login")) {
            window.location.href = "/login?reason=expired";
          }
          throw {
            error: {
              code: "unauthorized",
              message: "Session is not active or token expired.",
            },
          };
        }
      } catch (refreshErr) {
        isRefreshing = false;
        refreshSubscribers = [];
        throw refreshErr;
      }
    }

    // Process JSON or empty response
    const contentType = response.headers.get("content-type");
    let data = null;
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const errorObj =
        data && data.error
          ? data.error
          : {
              code: `http_${response.status}`,
              message: typeof data === "string" ? data : "An unexpected server error occurred.",
            };
      throw { error: errorObj, status: response.status };
    }

    return data;
  } catch (err) {
    if (err.error) throw err;
    throw {
      error: {
        code: "network_error",
        message: "Network connection failure. Please verify backend server is reachable at http://localhost:8000.",
      },
      status: 0,
    };
  }
}

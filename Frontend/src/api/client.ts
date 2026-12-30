const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

// In-memory GET response cache; cleared automatically on any mutation or auth change
const getCache = new Map<string, unknown>();

type OutageListener = () => void;
const outageListeners = new Set<OutageListener>();

export function subscribeServiceUnavailable(listener: OutageListener) {
  outageListeners.add(listener);
  return () => {
    outageListeners.delete(listener);
  };
}

function notifyServiceUnavailable() {
  outageListeners.forEach((cb) => cb());
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export function clearApiCache() {
  getCache.clear();
}

export function getAuthToken(): string | null {
  return localStorage.getItem("srb_token");
}

export function setAuthToken(token: string | null) {
  clearApiCache();
  if (token) {
    localStorage.setItem("srb_token", token);
  } else {
    localStorage.removeItem("srb_token");
  }
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

interface RequestOptions extends RequestInit {
  bypassCache?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { bypassCache = false, ...fetchOptions } = options;
  const method = (fetchOptions.method || "GET").toUpperCase();
  const token = getAuthToken();
  const cacheKey = `${token || "anon"}:${path}`;

  if (method === "GET" && !bypassCache && getCache.has(cacheKey)) {
    return getCache.get(cacheKey) as T;
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...fetchOptions,
      headers,
    });
  } catch {
    notifyServiceUnavailable();
    throw new ApiError("Unable to reach server. Restoring services...", 503, null);
  }

  if (res.status === 502 || res.status === 503 || res.status === 504) {
    notifyServiceUnavailable();
    throw new ApiError("Service temporarily unavailable", res.status, null);
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message = data?.detail || `Request failed (${res.status})`;
    throw new ApiError(message, res.status, data);
  }

  if (method === "GET") {
    getCache.set(cacheKey, data);
  } else {
    // Any POST / PATCH / PUT / DELETE invalidates cached GET responses
    clearApiCache();
  }

  return data as T;
}

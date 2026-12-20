import * as SecureStore from "expo-secure-store";

const SESSION_COOKIE_KEY = "diamedia_better_auth_cookie";
const USER_STORAGE_KEY = "diamedia_auth_user";

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_BETTER_AUTH_URL ||
  process.env.EXPO_PUBLIC_APP_URL ||
  "https://diamedia.in"
).replace(/\/$/, "");

export interface AuthUser {
  id?: string;
  username: string;
  name: string;
  email?: string;
  dob?: string;
  persona?: "boy" | "girl" | string;
  mobile?: string;
}

export interface ApiResult<T = Record<string, unknown>> {
  ok: boolean;
  data?: T;
  error?: string;
  status: number;
}

async function getStoredCookie(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(SESSION_COOKIE_KEY);
  } catch {
    return null;
  }
}

async function saveCookieFromResponse(res: Response): Promise<void> {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return;
  // Extract cookie name=value pairs for React Native requests
  const pairs = setCookie
    .split(/,(?=[^;]+?=)/)
    .map((part) => part.split(";")[0]?.trim())
    .filter(Boolean);
  if (pairs.length > 0) {
    try {
      await SecureStore.setItemAsync(SESSION_COOKIE_KEY, pairs.join("; "));
    } catch {
      // Ignore secure store errors on unsupported platforms
    }
  }
}

export async function getStoredUser(): Promise<AuthUser | null> {
  try {
    const raw = await SecureStore.getItemAsync(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export async function saveStoredUser(user: AuthUser | null): Promise<void> {
  try {
    if (user) {
      await SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      await SecureStore.deleteItemAsync(USER_STORAGE_KEY);
      await SecureStore.deleteItemAsync(SESSION_COOKIE_KEY);
    }
  } catch {
    // Ignore secure store errors
  }
}

async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  const url = `${API_BASE_URL}${path}`;
  const cookie = await getStoredCookie();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Origin: API_BASE_URL,
    ...(cookie ? { Cookie: cookie } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    await saveCookieFromResponse(res);

    let json: any = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error:
          json?.message ||
          json?.error ||
          `Request failed (${res.status}). Please try again.`,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: json as T,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error:
        "Network error. Please check your connection and EXPO_PUBLIC_APP_URL.",
    };
  }
}

function normalizeUser(raw: any, fallbackEmail?: string): AuthUser {
  const email = raw?.email || fallbackEmail;
  const fallbackHandle = email ? email.split("@")[0] : "author";
  return {
    id: raw?.id,
    username: raw?.username || fallbackHandle,
    name: raw?.name || fallbackHandle,
    email,
    dob: raw?.dob,
    persona: raw?.persona,
    mobile: raw?.mobile,
  };
}

/**
 * Better Auth REST client tailored for React Native (uses expo-secure-store).
 * Mirrors diamedia-next-web-v2/src/lib/auth-client.ts endpoints without
 * requiring unapproved npm packages.
 */
export const authClient = {
  async getSession(): Promise<ApiResult<{ user: AuthUser } | null>> {
    const res = await apiRequest<any>("/api/auth/get-session", {
      method: "GET",
    });
    if (!res.ok || !res.data?.user) {
      return { ok: res.ok, status: res.status, data: null, error: res.error };
    }
    const user = normalizeUser(res.data.user);
    await saveStoredUser(user);
    return { ok: true, status: res.status, data: { user } };
  },

  /**
   * Sends a 6-digit Better Auth emailOTP sign-in code via the web app's Brevo SMTP.
   */
  async sendSignInOtp(email: string): Promise<ApiResult> {
    return apiRequest("/api/auth/email-otp/send-verification-otp", {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        type: "sign-in",
      }),
    });
  },

  /**
   * Signs in an existing user using their email + 6-digit Better Auth OTP code.
   */
  async signInWithEmailOtp(
    email: string,
    otp: string
  ): Promise<ApiResult<{ user: AuthUser }>> {
    const cleanEmail = email.trim().toLowerCase();
    const res = await apiRequest<any>("/api/auth/sign-in/email-otp", {
      method: "POST",
      body: JSON.stringify({
        email: cleanEmail,
        otp: otp.trim(),
      }),
    });
    if (!res.ok) return res;
    const user = normalizeUser(res.data?.user, cleanEmail);
    await saveStoredUser(user);
    return { ok: true, status: res.status, data: { user } };
  },

  async signInWithEmail(
    email: string,
    password: string
  ): Promise<ApiResult<{ user: AuthUser }>> {
    const cleanEmail = email.trim().toLowerCase();
    const res = await apiRequest<any>("/api/auth/sign-in/email", {
      method: "POST",
      body: JSON.stringify({ email: cleanEmail, password }),
    });
    if (!res.ok) return res;
    const user = normalizeUser(res.data?.user, cleanEmail);
    await saveStoredUser(user);
    return { ok: true, status: res.status, data: { user } };
  },

  async signInWithUsername(
    username: string,
    password: string
  ): Promise<ApiResult<{ user: AuthUser }>> {
    const cleanUsername = username.trim().replace(/^@/, "").toLowerCase();
    const res = await apiRequest<any>("/api/auth/sign-in/username", {
      method: "POST",
      body: JSON.stringify({ username: cleanUsername, password }),
    });
    if (!res.ok) return res;
    const user = normalizeUser(res.data?.user);
    await saveStoredUser(user);
    return { ok: true, status: res.status, data: { user } };
  },

  async signUpWithEmail(payload: {
    email: string;
    password: string;
    name: string;
    username: string;
    dob: string;
    persona: "boy" | "girl";
  }): Promise<ApiResult<{ user: AuthUser }>> {
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanUsername = payload.username.trim().replace(/^@/, "").toLowerCase();
    const res = await apiRequest<any>("/api/auth/sign-up/email", {
      method: "POST",
      body: JSON.stringify({
        email: cleanEmail,
        password: payload.password,
        name: payload.name.trim() || cleanUsername,
        username: cleanUsername,
        dob: payload.dob,
        persona: payload.persona,
      }),
    });
    if (!res.ok) return res;

    // Best-effort metadata sync matching web app NewDiaryView
    await apiRequest("/api/register/complete", {
      method: "POST",
      body: JSON.stringify({
        email: cleanEmail,
        dob: payload.dob,
        persona: payload.persona,
        username: cleanUsername,
      }),
    });

    const user = normalizeUser(
      {
        ...res.data?.user,
        username: cleanUsername,
        name: payload.name.trim() || cleanUsername,
        dob: payload.dob,
        persona: payload.persona,
      },
      cleanEmail
    );
    await saveStoredUser(user);
    return { ok: true, status: res.status, data: { user } };
  },

  async sendRegisterOtp(
    email: string
  ): Promise<ApiResult<{ message?: string; devOtp?: string }>> {
    return apiRequest("/api/register/send-otp", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  },

  async verifyRegisterOtp(
    email: string,
    otp: string
  ): Promise<ApiResult<{ success?: boolean; message?: string }>> {
    return apiRequest("/api/register/verify-otp", {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      }),
    });
  },

  async checkUsername(
    username: string
  ): Promise<ApiResult<{ available: boolean; message?: string }>> {
    return apiRequest("/api/register/check-username", {
      method: "POST",
      body: JSON.stringify({
        username: username.trim().replace(/^@/, ""),
      }),
    });
  },

  async signOut(): Promise<void> {
    await apiRequest("/api/auth/sign-out", { method: "POST" });
    await saveStoredUser(null);
  },
};

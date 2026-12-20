import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient, usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const USER_STORAGE_KEY = "diamedia_auth_user";
const APP_SCHEME = "diamediareactapkv2";

/**
 * Normalizes the backend URL for web, Android/iOS emulators, and physical devices.
 * - Upgrades apex https://diamedia.in to https://www.diamedia.in (avoids 308 redirect).
 * - On native devices, maps localhost/127.0.0.1 to the Metro host LAN IP (or 10.0.2.2
 *   on Android emulator) so requests reach the local Next.js server on port 2024.
 */
function resolveApiBaseUrl(): string {
  const raw = (
    process.env.EXPO_PUBLIC_BETTER_AUTH_URL ||
    process.env.EXPO_PUBLIC_APP_URL ||
    "http://localhost:2024"
  )
    .trim()
    .replace(/\/+$/, "");

  if (raw === "https://diamedia.in" || raw === "http://diamedia.in") {
    return "https://www.diamedia.in";
  }

  if (Platform.OS !== "web") {
    try {
      const parsed = new URL(raw);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        const hostUri = Constants.expoConfig?.hostUri;
        const metroHost = hostUri?.split(":")[0];
        if (metroHost && metroHost !== "localhost" && metroHost !== "127.0.0.1") {
          parsed.hostname = metroHost;
          return parsed.origin;
        }
        if (Platform.OS === "android") {
          parsed.hostname = "10.0.2.2";
          return parsed.origin;
        }
      }
    } catch {
      // Leave raw URL unchanged if it cannot be parsed
    }
  }

  return raw;
}

export const API_BASE_URL = resolveApiBaseUrl();

const isWeb = Platform.OS === "web";

/**
 * Official Better Auth client for Expo / React Native.
 * Uses @better-auth/expo with expo-secure-store for cookie & session persistence,
 * plus username() and emailOTP() plugins matching diamedia-next-web-v2/src/lib/auth.ts.
 */
export const betterAuthClient = createAuthClient({
  baseURL: API_BASE_URL,
  fetchOptions: isWeb
    ? {
        credentials: "include",
      }
    : {
        headers: {
          // Live backend trusts https://www.diamedia.in and https://diamedia.in
          Origin: API_BASE_URL,
        },
      },
  plugins: [
    expoClient({
      scheme: APP_SCHEME,
      storagePrefix: "diamedia",
      storage: SecureStore,
    }),
    usernameClient(),
    emailOTPClient(),
  ],
});

export const useSession = betterAuthClient.useSession;

export interface AuthUser {
  id?: string;
  username: string;
  name: string;
  email?: string;
  dob?: string;
  persona?: "boy" | "girl" | string;
  mobile?: string;
  image?: string | null;
}

export interface ApiResult<T = Record<string, unknown>> {
  ok: boolean;
  data?: T;
  error?: string;
  status: number;
}

export async function getStoredUser(): Promise<AuthUser | null> {
  if (isWeb) {
    try {
      const raw = globalThis.localStorage?.getItem(USER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }
  try {
    const raw = await SecureStore.getItemAsync(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export async function saveStoredUser(user: AuthUser | null): Promise<void> {
  if (isWeb) {
    try {
      if (user) {
        globalThis.localStorage?.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        globalThis.localStorage?.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
    return;
  }
  try {
    if (user) {
      await SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      await SecureStore.deleteItemAsync(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore secure store errors
  }
}

async function getAuthCookieHeader(): Promise<string> {
  if (isWeb) return "";
  try {
    return (await betterAuthClient.getCookie()) || "";
  } catch {
    return "";
  }
}

/**
 * Helper for custom Next.js API routes (/api/register/*, /api/diary/*, etc.)
 * reusing the Better Auth session cookie stored by @better-auth/expo.
 */
export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  const url = `${API_BASE_URL}${path}`;
  const cookie = await getAuthCookieHeader();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(isWeb ? {} : { Origin: API_BASE_URL }),
    ...(cookie ? { Cookie: cookie } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: isWeb ? "include" : "omit",
    });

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
        "Network error. Please check your internet connection and try again.",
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
    image: raw?.image ?? null,
  };
}

function extractBetterAuthError(
  error: any,
  fallback: string
): { message: string; status: number } {
  const status = typeof error?.status === "number" ? error.status : 400;
  const message =
    error?.message ||
    error?.statusText ||
    (typeof error === "string" ? error : fallback);
  return { message, status };
}

/**
 * Unified auth API used by screens & AppProvider.
 * Delegates Better Auth endpoints to the official betterAuthClient and
 * custom registration endpoints to apiRequest with the stored session cookie.
 */
export const authClient = {
  raw: betterAuthClient,
  getCookie: getAuthCookieHeader,

  async getSession(): Promise<ApiResult<{ user: AuthUser } | null>> {
    try {
      const res = await betterAuthClient.getSession();
      if (res?.error) {
        const err = extractBetterAuthError(
          res.error,
          "Could not verify session."
        );
        return { ok: false, status: err.status, data: null, error: err.message };
      }
      const rawUser = res?.data?.user;
      if (!rawUser) {
        return { ok: true, status: 200, data: null };
      }
      const user = normalizeUser(rawUser);
      await saveStoredUser(user);
      return { ok: true, status: 200, data: { user } };
    } catch {
      return {
        ok: false,
        status: 0,
        data: null,
        error: "Network error while checking session.",
      };
    }
  },

  /**
   * Sends a 6-digit Better Auth emailOTP sign-in code via the web app's Brevo SMTP.
   */
  async sendSignInOtp(email: string): Promise<ApiResult> {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await betterAuthClient.emailOtp.sendVerificationOtp({
        email: cleanEmail,
        type: "sign-in",
      });
      if (res?.error) {
        const err = extractBetterAuthError(
          res.error,
          "Failed to dispatch verification code."
        );
        return { ok: false, status: err.status, error: err.message };
      }
      return { ok: true, status: 200, data: (res?.data as Record<string, unknown>) || {} };
    } catch {
      return {
        ok: false,
        status: 0,
        error: "Network error while sending verification code.",
      };
    }
  },

  /**
   * Signs in an existing user using their email + 6-digit Better Auth OTP code.
   */
  async signInWithEmailOtp(
    email: string,
    otp: string
  ): Promise<ApiResult<{ user: AuthUser }>> {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await betterAuthClient.signIn.emailOtp({
        email: cleanEmail,
        otp: otp.trim(),
      });
      if (res?.error) {
        const err = extractBetterAuthError(
          res.error,
          "Invalid or expired verification code."
        );
        return { ok: false, status: err.status, error: err.message };
      }
      const user = normalizeUser(res?.data?.user, cleanEmail);
      await saveStoredUser(user);
      return { ok: true, status: 200, data: { user } };
    } catch {
      return {
        ok: false,
        status: 0,
        error: "Network error while verifying code.",
      };
    }
  },

  async signInWithEmail(
    email: string,
    password: string,
    rememberMe = true
  ): Promise<ApiResult<{ user: AuthUser }>> {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await betterAuthClient.signIn.email({
        email: cleanEmail,
        password,
        rememberMe,
      });
      if (res?.error) {
        const err = extractBetterAuthError(
          res.error,
          "Invalid email or secret key."
        );
        return { ok: false, status: err.status, error: err.message };
      }
      const user = normalizeUser(res?.data?.user, cleanEmail);
      await saveStoredUser(user);
      return { ok: true, status: 200, data: { user } };
    } catch {
      return {
        ok: false,
        status: 0,
        error: "Network error while signing in.",
      };
    }
  },

  async signInWithUsername(
    username: string,
    password: string,
    rememberMe = true
  ): Promise<ApiResult<{ user: AuthUser }>> {
    const cleanUsername = username.trim().replace(/^@/, "").toLowerCase();
    try {
      const res = await betterAuthClient.signIn.username({
        username: cleanUsername,
        password,
        rememberMe,
      });
      if (res?.error) {
        const err = extractBetterAuthError(
          res.error,
          "Invalid username or secret key."
        );
        return { ok: false, status: err.status, error: err.message };
      }
      const user = normalizeUser(res?.data?.user);
      await saveStoredUser(user);
      return { ok: true, status: 200, data: { user } };
    } catch {
      return {
        ok: false,
        status: 0,
        error: "Network error while signing in.",
      };
    }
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
    const cleanUsername = payload.username
      .trim()
      .replace(/^@/, "")
      .toLowerCase();
    const cleanName = payload.name.trim() || cleanUsername;

    try {
      const signUpPayload = {
        email: cleanEmail,
        password: payload.password,
        name: cleanName,
        username: cleanUsername,
        dob: payload.dob,
        persona: payload.persona,
      };
      const res = await betterAuthClient.signUp.email(
        signUpPayload as Parameters<typeof betterAuthClient.signUp.email>[0]
      );
      if (res?.error) {
        const err = extractBetterAuthError(
          res.error,
          "Could not create your diary. Please try again."
        );
        return { ok: false, status: err.status, error: err.message };
      }

      // Finalize profile fields (dob, persona, username, emailVerified) matching NewDiaryView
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
          ...res?.data?.user,
          username: cleanUsername,
          name: cleanName,
          dob: payload.dob,
          persona: payload.persona,
        },
        cleanEmail
      );
      await saveStoredUser(user);
      return { ok: true, status: 200, data: { user } };
    } catch {
      return {
        ok: false,
        status: 0,
        error: "Network error while creating your diary.",
      };
    }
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
  ): Promise<
    ApiResult<{
      available: boolean;
      ownedByCurrentUser?: boolean;
      message?: string;
      username?: string;
    }>
  > {
    return apiRequest("/api/register/check-username", {
      method: "POST",
      body: JSON.stringify({
        username: username.trim().replace(/^@/, ""),
      }),
    });
  },

  async signOut(): Promise<void> {
    try {
      await betterAuthClient.signOut();
    } catch {
      // Clear local session even if offline
    }
    await saveStoredUser(null);
  },
};

import { apiClient } from "@/lib/api-client";

import {
  type AuthTokens,
  type AuthUser,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  meResponseSchema,
  type ResetPasswordPayload,
  toAuthUser,
  tokenResponseSchema,
} from "@/features/auth/schemas";

/**
 * Auth endpoints of the API contract (docs/API-CONTRACT.md). Paths are relative to
 * NEXT_PUBLIC_API_BASE_URL (e.g. http://localhost:8000/api/v1). The rest of the feature
 * only depends on these functions and the schemas.
 */
export const authApi = {
  /** Returns the token pair; the user comes from `me()` (login doesn't include it). */
  login: async (values: LoginFormValues): Promise<AuthTokens | null> =>
    (await apiClient.post("/auth/login", values, { schema: tokenResponseSchema, skipAuth: true }))
      .data ?? null,

  /**
   * Bearer mode sends the refresh token and must store the rotated one it gets back;
   * cookie mode relies on the refresh cookie.
   */
  refresh: async (refreshToken?: string): Promise<AuthTokens | null> =>
    (
      await apiClient.post("/auth/refresh", refreshToken ? { refreshToken } : undefined, {
        schema: tokenResponseSchema,
        skipAuth: true,
      })
    ).data ?? null,

  /** The signed-in user, mapped to the app's `AuthUser`. */
  me: async (): Promise<AuthUser> =>
    toAuthUser((await apiClient.get("/users/me", { schema: meResponseSchema })).data),

  /** Revokes this device's refresh token. Access tokens stay valid until they expire. */
  logout: (refreshToken?: string) =>
    apiClient.post<void>("/auth/logout", refreshToken ? { refreshToken } : undefined, {
      skipAuth: true,
    }),

  /** Revokes every session of the signed-in user. */
  logoutAll: () => apiClient.post<void>("/auth/logout-all"),

  changePassword: (values: { currentPassword: string; newPassword: string }) =>
    apiClient.put<void>("/auth/password", values),

  forgotPassword: (values: ForgotPasswordFormValues) =>
    apiClient.post<void>("/auth/password/forgot", values, { skipAuth: true }),

  /** Sets a new password with the token from the reset email (link to /reset-password). */
  resetPassword: ({ token, password }: ResetPasswordPayload) =>
    apiClient.post<void>(
      "/auth/password/reset",
      { token, newPassword: password },
      { skipAuth: true },
    ),

  /** Confirms an email address with the token from the email (link to /verify-email). */
  verifyEmail: (token: string) =>
    apiClient.post<void>("/auth/email/verify", { token }, { skipAuth: true }),

  /** Sends the verification email again. Always succeeds, whether or not the email exists. */
  resendVerification: (email: string) =>
    apiClient.post<void>("/auth/email/resend", { email }, { skipAuth: true }),
};

export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
  verifyEmail: (token: string) => [...authKeys.all, "verify-email", token] as const,
};

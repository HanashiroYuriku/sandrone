import { z } from "zod";

import { ROLE_PERMISSIONS } from "@/config/roles";
import { dataSchema } from "@/lib/schemas";
import { resolveRolePermissions, type GrantedPermission } from "@/lib/permissions";

/*
 * Response schemas, following docs/API-CONTRACT.md: validate what the backend sends and
 * derive the types from it. The backend's user (`ApiUser`) is mapped to the app's
 * `AuthUser`, which guards and menus use.
 */

const grantedPermissionSchema = z.custom<GrantedPermission>(
  (value) => typeof value === "string" && (value === "*" || /^[^.\s]+\.[^.\s]+$/.test(value)),
  { message: 'Permissions must look like "resource.action" or "*"' },
);

export const tenantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
});

/** The user as the API sends it (`GET /users/me`). */
export const apiUserSchema = z.object({
  id: z.string().min(1),
  username: z.string().min(1),
  email: z.email(),
  displayName: z.string().nullish(),
  role: z.string().min(1),
  emailVerified: z.boolean().optional(),
  createdAt: z.string().optional(),
  /** Optional extensions: a backend may send these; the contract doesn't require them. */
  avatarUrl: z.url().nullish(),
  permissions: z.array(grantedPermissionSchema).optional(),
  tenants: z.array(tenantSchema).optional(),
});

export type ApiUser = z.infer<typeof apiUserSchema>;

/** The signed-in user as the app uses it. */
export const authUserSchema = z.object({
  id: z.string().min(1),
  username: z.string().optional(),
  name: z.string().min(1),
  email: z.email(),
  avatarUrl: z.url().nullish(),
  roles: z.array(z.string()),
  permissions: z.array(grantedPermissionSchema),
  tenants: z.array(tenantSchema).default([]),
  emailVerified: z.boolean().optional(),
});

/** Maps the API user: display name, role list, and permissions from ROLE_PERMISSIONS. */
export function toAuthUser(user: ApiUser): AuthUser {
  return {
    id: user.id,
    username: user.username,
    name: user.displayName?.trim() || user.username,
    email: user.email,
    avatarUrl: user.avatarUrl ?? null,
    roles: [user.role],
    permissions: user.permissions ?? resolveRolePermissions([user.role], ROLE_PERMISSIONS),
    tenants: user.tenants ?? [],
    emailVerified: user.emailVerified,
  };
}

export const meResponseSchema = dataSchema(apiUserSchema);

/**
 * Tokens from login and refresh. The refresh token is opaque and rotates: store the new one
 * after every refresh. In cookie mode the server keeps it in an httpOnly cookie instead.
 */
export const authTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1).optional(),
  tokenType: z.string().optional(),
  /** Seconds until the access token expires. */
  expiresIn: z.number().optional(),
  accessExpiresAt: z.string().optional(),
  refreshExpiresAt: z.string().optional(),
});

/** `POST /auth/login` and `POST /auth/refresh`. Cookie-mode backends may send no tokens. */
export const tokenResponseSchema = z.object({ data: authTokensSchema.nullish() });

export type Tenant = z.infer<typeof tenantSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type AuthTokens = z.infer<typeof authTokensSchema>;

/*
 * Form schemas: shared by the form state and the request payload. Error messages are
 * message keys (src/lib/i18n/messages), translated where the form shows them.
 */

export const loginFormSchema = z.object({
  email: z.email("validation.email"),
  password: z.string().min(1, "validation.passwordRequired"),
});

export const forgotPasswordFormSchema = z.object({
  email: z.email("validation.email"),
});

/**
 * New password from a reset link. Only length is checked here; complexity rules belong to
 * the backend, whose field errors are shown on the field.
 */
export const resetPasswordFormSchema = z
  .object({
    password: z
      .string()
      .min(8, "validation.passwordTooShort")
      .max(128, "validation.passwordTooLong"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "validation.passwordMismatch",
    path: ["confirmPassword"],
  });

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;

/** Body of the reset request: the token from the email link and the new password. */
export interface ResetPasswordPayload {
  token: string;
  password: string;
}
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;

import { z } from "zod";

import type { GrantedPermission } from "@/lib/permissions";

/* Response schemas: validate what the backend sends, and derive the types from them. */

const grantedPermissionSchema = z.custom<GrantedPermission>(
  (value) => typeof value === "string" && (value === "*" || /^[^.\s]+\.[^.\s]+$/.test(value)),
  { message: 'Permissions must look like "resource.action" or "*"' },
);

export const tenantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
});

export const authUserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.email(),
  avatarUrl: z.url().nullish(),
  roles: z.array(z.string()),
  permissions: z.array(grantedPermissionSchema),
  tenants: z.array(tenantSchema).default([]),
});

export const authTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1).optional(),
});

/** In cookie mode the server sets httpOnly cookies and `tokens` is omitted. */
export const loginResponseSchema = z.object({
  user: authUserSchema,
  tokens: authTokensSchema.optional(),
});

/** Cookie-mode refresh endpoints usually answer 204, hence nullish. */
export const refreshResponseSchema = authTokensSchema.nullish();

export type Tenant = z.infer<typeof tenantSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type AuthTokens = z.infer<typeof authTokensSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;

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

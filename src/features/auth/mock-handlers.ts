import { ROLE_PERMISSIONS } from "@/config/roles";
import {
  type ApiUser,
  type AuthUser,
  forgotPasswordFormSchema,
  loginFormSchema,
  toAuthUser,
} from "@/features/auth/schemas";
import { createId } from "@/lib/utils";
import { hasPermission, type Permission, resolveRolePermissions } from "@/lib/permissions";
import { type MockHandler, mockError, mockSuccess } from "@/mocks/mock-fetch";
import { mockZodError } from "@/mocks/utils";

/** Demo accounts for the mock API. Every account uses the password below. */
export const DEMO_PASSWORD = "password";

const seleniasync = { id: "seleniasync", name: "Seleniasync" };
const seleniasyncRetail = { id: "seleniasync-retail", name: "Seleniasync Retail" };

/**
 * The demo users as the API sends them from `GET /users/me`: one `role` each, mapped to
 * permissions by src/config/roles.ts. `tenants` is an optional extension of the contract,
 * used here to demo the tenant switcher.
 */
export const demoUsers: readonly ApiUser[] = [
  {
    id: "u-admin",
    username: "hanashiro.yuriku",
    displayName: "Hanashiro Yuriku",
    email: "admin@seleniasync.com",
    role: "admin",
    emailVerified: true,
    createdAt: "2026-01-05T08:00:00Z",
    tenants: [seleniasync, seleniasyncRetail],
  },
  {
    id: "u-manager",
    username: "yuriku",
    displayName: "Yuriku",
    email: "manager@seleniasync.com",
    role: "manager",
    emailVerified: true,
    createdAt: "2026-02-10T08:00:00Z",
    tenants: [seleniasync],
  },
  {
    id: "u-cashier",
    username: "riku",
    displayName: "Riku",
    email: "cashier@seleniasync.com",
    role: "cashier",
    emailVerified: true,
    createdAt: "2026-03-15T08:00:00Z",
    tenants: [seleniasync],
  },
];

/** What a demo account may do, for the login screen's account picker. */
export function demoPermissions(user: ApiUser) {
  return user.permissions ?? resolveRolePermissions([user.role], ROLE_PERMISSIONS);
}

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60_000;
/** Cookie mode can't read httpOnly cookies in the browser, so the mock remembers the user here. */
const COOKIE_SESSION_KEY = "sandrone-mock-session";
/** Live refresh tokens: token → user id. Each is used once (rotation), like the real API. */
const REFRESH_TOKENS_KEY = "sandrone-mock-refresh-tokens";

/*
 * Account recovery in the mock. A real backend emails links; the mock "delivers" them to a
 * demo mailbox in localStorage, shown on the forgot-password screen in mock mode.
 */
const MAILBOX_KEY = "sandrone-mock-mailbox";
const RESET_TOKENS_KEY = "sandrone-mock-reset-tokens";
const PASSWORDS_KEY = "sandrone-mock-passwords";
const VERIFIED_TOKENS_KEY = "sandrone-mock-verified-tokens";
const RESET_TOKEN_TTL_MS = 30 * 60_000;

/** Tokens the mock accepts on /verify-email: any starting with this, each once. */
export const MOCK_VERIFY_TOKEN_PREFIX = "mock-verify-";

export interface MockMail {
  to: string;
  kind: "reset-password";
  /** Path and query of the link in the email, e.g. "/reset-password?token=…". */
  link: string;
  sentAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

/** The demo mailbox, newest first. */
export function readMockMailbox(): MockMail[] {
  return readJson<MockMail[]>(MAILBOX_KEY, []);
}

/** The password a demo user signs in with: the shared demo password unless reset. */
function passwordFor(email: string): string {
  return readJson<Record<string, string>>(PASSWORDS_KEY, {})[email.toLowerCase()] ?? DEMO_PASSWORD;
}

/** A token pair shaped like the API's login and refresh responses. */
function issueTokens(userId: string) {
  const now = Date.now();
  const accessExpiresAt = now + ACCESS_TOKEN_TTL_SECONDS * 1000;
  const refreshToken = `mock-refresh.${userId}.${createId()}`;
  writeJson(REFRESH_TOKENS_KEY, {
    ...readJson<Record<string, string>>(REFRESH_TOKENS_KEY, {}),
    [refreshToken]: userId,
  });
  return {
    accessToken: `mock-access.${userId}.${accessExpiresAt}`,
    refreshToken,
    tokenType: "Bearer",
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    accessExpiresAt: new Date(accessExpiresAt).toISOString(),
    refreshExpiresAt: new Date(now + REFRESH_TOKEN_TTL_MS).toISOString(),
  };
}

/** Removes a refresh token; returns the user it belonged to, if it was live. */
function revokeRefreshToken(token: string): string | undefined {
  const { [token]: userId, ...rest } = readJson<Record<string, string>>(REFRESH_TOKENS_KEY, {});
  writeJson(REFRESH_TOKENS_KEY, rest);
  return userId;
}

function readRefreshToken(payload: unknown): string | undefined {
  return typeof payload === "object" && payload !== null && "refreshToken" in payload
    ? String(payload.refreshToken)
    : undefined;
}

function findUser(id: string | undefined): ApiUser | undefined {
  return demoUsers.find((user) => user.id === id);
}

/** The caller as the API user, from the bearer token or the mock cookie session. */
function getMockApiUser(request: Request): ApiUser | undefined {
  const header = request.headers.get("Authorization");
  if (header?.startsWith("Bearer ")) {
    const [kind, userId, expiresAt] = header.slice("Bearer ".length).split(".");
    if (kind !== "mock-access" || Number(expiresAt) < Date.now()) return undefined;
    return findUser(userId);
  }
  return findUser(window.localStorage.getItem(COOKIE_SESSION_KEY) ?? undefined);
}

/**
 * Resolves the caller, with permissions, from the bearer token or the mock cookie
 * session. Exported so other features' mock handlers can protect their endpoints.
 */
export function getMockUser(request: Request): AuthUser | undefined {
  const user = getMockApiUser(request);
  return user ? toAuthUser(user) : undefined;
}

/**
 * Guards a mock endpoint the way a real backend must: 401 without a session, 403
 * without the permission. Returns the user, or the error response to send back.
 *
 *   const auth = requireMockPermission(request, "items.read");
 *   if (auth instanceof Response) return auth;
 */
export function requireMockPermission(
  request: Request,
  permission: Permission,
): AuthUser | Response {
  const user = getMockUser(request);
  if (!user) return mockError(401, "Not signed in.");
  if (!hasPermission(user, permission)) {
    return mockError(403, "You don't have permission to do this.");
  }
  return user;
}

const invalidLink = () =>
  mockError(400, "This link is invalid or has expired. Request a new one.", {
    code: "INVALID_TOKEN",
  });

const tooShort = (field: string) =>
  mockError(422, "Validation failed", { errors: { [field]: ["Use at least 8 characters."] } });

export const authMockHandlers: MockHandler[] = [
  {
    method: "POST",
    path: "/auth/login",
    handle: async ({ body }) => {
      const parsed = loginFormSchema.safeParse(await body());
      if (!parsed.success) return mockZodError(parsed.error);

      const user = demoUsers.find(
        (candidate) => candidate.email.toLowerCase() === parsed.data.email.toLowerCase(),
      );
      if (!user || parsed.data.password !== passwordFor(user.email)) {
        return mockError(401, "Incorrect email or password.", { code: "INVALID_CREDENTIALS" });
      }

      window.localStorage.setItem(COOKIE_SESSION_KEY, user.id);
      return mockSuccess(issueTokens(user.id), { message: "Login successful" });
    },
  },
  {
    method: "POST",
    path: "/auth/refresh",
    handle: async ({ body }) => {
      const token = readRefreshToken(await body());

      if (token === undefined) {
        // Cookie mode: the "refresh cookie" is the mock session itself.
        return window.localStorage.getItem(COOKIE_SESSION_KEY)
          ? mockSuccess(undefined, { message: "Token refreshed" })
          : mockError(401, "Session expired.");
      }

      // Rotation: the presented token is spent and a new pair is issued.
      const user = findUser(revokeRefreshToken(token));
      return user
        ? mockSuccess(issueTokens(user.id), { message: "Token refreshed" })
        : mockError(401, "Session expired.");
    },
  },
  {
    method: "GET",
    path: "/users/me",
    handle: ({ request }) => {
      const user = getMockApiUser(request);
      return user ? mockSuccess(user) : mockError(401, "Not signed in.");
    },
  },
  {
    method: "POST",
    path: "/auth/logout",
    handle: async ({ body }) => {
      const token = readRefreshToken(await body());
      if (token) revokeRefreshToken(token);
      window.localStorage.removeItem(COOKIE_SESSION_KEY);
      return mockSuccess(undefined, { message: "Logged out" });
    },
  },
  {
    method: "POST",
    path: "/auth/logout-all",
    handle: ({ request }) => {
      const user = getMockApiUser(request);
      if (!user) return mockError(401, "Not signed in.");
      const tokens = readJson<Record<string, string>>(REFRESH_TOKENS_KEY, {});
      writeJson(
        REFRESH_TOKENS_KEY,
        Object.fromEntries(Object.entries(tokens).filter(([, userId]) => userId !== user.id)),
      );
      window.localStorage.removeItem(COOKIE_SESSION_KEY);
      return mockSuccess(undefined, { message: "Logged out from all sessions" });
    },
  },
  {
    method: "PUT",
    path: "/auth/password",
    handle: async ({ request, body }) => {
      const user = getMockApiUser(request);
      if (!user) return mockError(401, "Not signed in.");
      const payload = (await body()) as
        { currentPassword?: unknown; newPassword?: unknown } | undefined;
      const newPassword = typeof payload?.newPassword === "string" ? payload.newPassword : "";
      if (payload?.currentPassword !== passwordFor(user.email)) {
        return mockError(400, "Current password is incorrect.", { code: "INVALID_CREDENTIALS" });
      }
      if (newPassword.length < 8) return tooShort("newPassword");
      writeJson(PASSWORDS_KEY, {
        ...readJson<Record<string, string>>(PASSWORDS_KEY, {}),
        [user.email.toLowerCase()]: newPassword,
      });
      return mockSuccess(undefined, { message: "Password changed" });
    },
  },
  {
    method: "POST",
    path: "/auth/password/forgot",
    handle: async ({ body }) => {
      const parsed = forgotPasswordFormSchema.safeParse(await body());
      if (!parsed.success) return mockZodError(parsed.error);

      const email = parsed.data.email.toLowerCase();
      if (demoUsers.some((user) => user.email.toLowerCase() === email)) {
        const token = `mock-reset-${createId()}`;
        const tokens = readJson<Record<string, { email: string; expiresAt: number }>>(
          RESET_TOKENS_KEY,
          {},
        );
        writeJson(RESET_TOKENS_KEY, {
          ...tokens,
          [token]: { email, expiresAt: Date.now() + RESET_TOKEN_TTL_MS },
        });
        const mail: MockMail = {
          to: email,
          kind: "reset-password",
          link: `/reset-password?token=${encodeURIComponent(token)}`,
          sentAt: new Date().toISOString(),
        };
        writeJson(MAILBOX_KEY, [mail, ...readMockMailbox()].slice(0, 10));
      }
      // Always succeed, so the endpoint doesn't reveal which emails have accounts.
      return mockSuccess(undefined, {
        message: "If the email is registered, a reset link has been sent",
      });
    },
  },
  {
    method: "POST",
    path: "/auth/password/reset",
    handle: async ({ body }) => {
      const payload = (await body()) as { token?: unknown; newPassword?: unknown } | undefined;
      const token = typeof payload?.token === "string" ? payload.token : "";
      const newPassword = typeof payload?.newPassword === "string" ? payload.newPassword : "";
      if (newPassword.length < 8) return tooShort("newPassword");

      const tokens = readJson<Record<string, { email: string; expiresAt: number }>>(
        RESET_TOKENS_KEY,
        {},
      );
      const entry = tokens[token];
      if (!entry || entry.expiresAt < Date.now()) return invalidLink();

      // One use only.
      const { [token]: _used, ...rest } = tokens;
      writeJson(RESET_TOKENS_KEY, rest);
      writeJson(PASSWORDS_KEY, {
        ...readJson<Record<string, string>>(PASSWORDS_KEY, {}),
        [entry.email]: newPassword,
      });
      return mockSuccess(undefined, { message: "Password has been reset" });
    },
  },
  {
    method: "POST",
    path: "/auth/email/verify",
    handle: async ({ body }) => {
      const payload = (await body()) as { token?: unknown } | undefined;
      const token = typeof payload?.token === "string" ? payload.token : "";
      const used = readJson<string[]>(VERIFIED_TOKENS_KEY, []);
      if (!token.startsWith(MOCK_VERIFY_TOKEN_PREFIX) || used.includes(token)) {
        return mockError(400, "This link is invalid or has already been used.", {
          code: "INVALID_TOKEN",
        });
      }
      writeJson(VERIFIED_TOKENS_KEY, [...used, token]);
      return mockSuccess(undefined, { message: "Email verified" });
    },
  },
  {
    method: "POST",
    path: "/auth/email/resend",
    handle: () =>
      mockSuccess(undefined, {
        message: "If the email needs verification, a new link has been sent",
      }),
  },
];

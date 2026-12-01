import type { AuthUser } from "@/features/auth/schemas";
import { forgotPasswordFormSchema, loginFormSchema } from "@/features/auth/schemas";
import { createId } from "@/lib/utils";
import { hasPermission, type Permission } from "@/lib/permissions";
import { type MockHandler, mockError, mockJson, mockNoContent } from "@/mocks/mock-fetch";

/** Demo accounts for the mock API. Every account uses the password below. */
export const DEMO_PASSWORD = "password";

const seleniasync = { id: "seleniasync", name: "Seleniasync" };
const seleniasyncRetail = { id: "seleniasync-retail", name: "Seleniasync Retail" };

export const demoUsers: readonly AuthUser[] = [
  {
    id: "u-admin",
    name: "Hanashiro Yuriku",
    email: "admin@seleniasync.com",
    avatarUrl: null,
    roles: ["admin"],
    permissions: ["*"],
    tenants: [seleniasync, seleniasyncRetail],
  },
  {
    id: "u-manager",
    name: "Yuriku",
    email: "manager@seleniasync.com",
    avatarUrl: null,
    roles: ["manager"],
    permissions: ["dashboard.read", "items.*", "kiosk.access"],
    tenants: [seleniasync],
  },
  {
    id: "u-cashier",
    name: "Riku",
    email: "cashier@seleniasync.com",
    avatarUrl: null,
    roles: ["cashier"],
    permissions: ["kiosk.access", "items.read"],
    tenants: [seleniasync],
  },
];

const ACCESS_TOKEN_TTL_MS = 15 * 60_000;
/** Cookie mode can't read httpOnly cookies in the browser, so the mock remembers the user here. */
const COOKIE_SESSION_KEY = "sandrone-mock-session";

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

function issueTokens(userId: string) {
  return {
    accessToken: `mock-access.${userId}.${Date.now() + ACCESS_TOKEN_TTL_MS}`,
    refreshToken: `mock-refresh.${userId}`,
  };
}

function findUser(id: string | undefined): AuthUser | undefined {
  return demoUsers.find((user) => user.id === id);
}

/**
 * Resolves the caller from the bearer token, or from the mock cookie session.
 * Exported so other features' mock handlers can protect their endpoints.
 */
export function getMockUser(request: Request): AuthUser | undefined {
  const header = request.headers.get("Authorization");
  if (header?.startsWith("Bearer ")) {
    const [kind, userId, expiresAt] = header.slice("Bearer ".length).split(".");
    if (kind !== "mock-access" || Number(expiresAt) < Date.now()) return undefined;
    return findUser(userId);
  }
  return findUser(window.localStorage.getItem(COOKIE_SESSION_KEY) ?? undefined);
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
    return mockError(403, "You don't have permission to do this.", { code: "FORBIDDEN" });
  }
  return user;
}

export const authMockHandlers: MockHandler[] = [
  {
    method: "POST",
    path: "/auth/login",
    handle: async ({ body }) => {
      const parsed = loginFormSchema.safeParse(await body());
      if (!parsed.success) {
        return mockError(422, "Check the highlighted fields.", {
          code: "VALIDATION_ERROR",
          errors: Object.fromEntries(
            parsed.error.issues.map((issue) => [issue.path.join("."), [issue.message]]),
          ),
        });
      }

      const user = demoUsers.find(
        (candidate) => candidate.email.toLowerCase() === parsed.data.email.toLowerCase(),
      );
      if (!user || parsed.data.password !== passwordFor(user.email)) {
        return mockError(401, "Incorrect email or password.", { code: "INVALID_CREDENTIALS" });
      }

      window.localStorage.setItem(COOKIE_SESSION_KEY, user.id);
      return mockJson({ user, tokens: issueTokens(user.id) });
    },
  },
  {
    method: "POST",
    path: "/auth/refresh",
    handle: async ({ body }) => {
      const payload = await body();
      const token =
        typeof payload === "object" && payload !== null && "refreshToken" in payload
          ? String(payload.refreshToken)
          : undefined;

      if (token === undefined) {
        // Cookie mode: the "refresh cookie" is the mock session itself.
        return window.localStorage.getItem(COOKIE_SESSION_KEY)
          ? mockNoContent()
          : mockError(401, "Session expired.");
      }

      const [kind, userId] = token.split(".");
      const user = kind === "mock-refresh" ? findUser(userId) : undefined;
      return user ? mockJson(issueTokens(user.id)) : mockError(401, "Session expired.");
    },
  },
  {
    method: "GET",
    path: "/auth/me",
    handle: ({ request }) => {
      const user = getMockUser(request);
      return user ? mockJson(user) : mockError(401, "Not signed in.");
    },
  },
  {
    method: "POST",
    path: "/auth/logout",
    handle: () => {
      window.localStorage.removeItem(COOKIE_SESSION_KEY);
      return mockNoContent();
    },
  },
  {
    method: "POST",
    path: "/auth/forgot-password",
    handle: async ({ body }) => {
      const parsed = forgotPasswordFormSchema.safeParse(await body());
      if (!parsed.success) return mockError(422, "Enter a valid email address.");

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
      return mockNoContent();
    },
  },
  {
    method: "POST",
    path: "/auth/reset-password",
    handle: async ({ body }) => {
      const payload = (await body()) as { token?: unknown; password?: unknown } | undefined;
      const token = typeof payload?.token === "string" ? payload.token : "";
      const password = typeof payload?.password === "string" ? payload.password : "";
      if (password.length < 8) {
        return mockError(422, "Check the highlighted fields.", {
          code: "VALIDATION_ERROR",
          errors: { password: ["Use at least 8 characters."] },
        });
      }

      const tokens = readJson<Record<string, { email: string; expiresAt: number }>>(
        RESET_TOKENS_KEY,
        {},
      );
      const entry = tokens[token];
      if (!entry || entry.expiresAt < Date.now()) {
        return mockError(400, "This link is invalid or has expired. Request a new one.", {
          code: "INVALID_TOKEN",
        });
      }

      // One use only.
      const { [token]: _used, ...rest } = tokens;
      writeJson(RESET_TOKENS_KEY, rest);
      writeJson(PASSWORDS_KEY, {
        ...readJson<Record<string, string>>(PASSWORDS_KEY, {}),
        [entry.email]: password,
      });
      return mockNoContent();
    },
  },
  {
    method: "POST",
    path: "/auth/verify-email",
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
      return mockNoContent();
    },
  },
];

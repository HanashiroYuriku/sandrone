import type { GrantedPermission } from "@/lib/permissions";

/**
 * What each backend role may do. The API contract sends one `role` per user, not a
 * permission list, so the UI derives permissions from this table (a user object that does
 * carry `permissions` uses those instead). Keep it in step with the backend's own checks:
 * the backend still enforces access, this only decides what the UI shows.
 *
 * Unknown roles get no permissions.
 */
export const ROLE_PERMISSIONS: Readonly<Record<string, readonly GrantedPermission[]>> = {
  admin: ["*"],
  manager: ["dashboard.read", "items.*", "kiosk.access"],
  cashier: ["kiosk.access", "items.read"],
  user: ["dashboard.read", "items.read"],
};

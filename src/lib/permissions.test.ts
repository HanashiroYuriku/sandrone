import { describe, expect, it } from "vitest";

import {
  canAccess,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  hasRole,
  resolveRolePermissions,
  type AccessSubject,
} from "@/lib/permissions";

const subject = (permissions: AccessSubject["permissions"], roles: string[] = []) => ({
  permissions,
  roles,
});

describe("hasPermission", () => {
  it("matches an exact permission", () => {
    expect(hasPermission(subject(["items.read"]), "items.read")).toBe(true);
    expect(hasPermission(subject(["items.read"]), "items.update")).toBe(false);
  });

  it("treats * as every permission", () => {
    expect(hasPermission(subject(["*"]), "reports.export")).toBe(true);
  });

  it("supports resource and action wildcards", () => {
    expect(hasPermission(subject(["items.*"]), "items.delete")).toBe(true);
    expect(hasPermission(subject(["items.*"]), "orders.delete")).toBe(false);
    expect(hasPermission(subject(["*.read"]), "orders.read")).toBe(true);
    expect(hasPermission(subject(["*.read"]), "orders.create")).toBe(false);
  });

  it("does not let a resource prefix match another resource", () => {
    expect(hasPermission(subject(["item.read"]), "items.read")).toBe(false);
  });

  it("denies a missing subject", () => {
    expect(hasPermission(null, "items.read")).toBe(false);
    expect(hasPermission(undefined, "items.read")).toBe(false);
  });
});

describe("any / all / roles", () => {
  const manager = subject(["dashboard.read", "items.*"], ["manager"]);

  it("hasAnyPermission needs one", () => {
    expect(hasAnyPermission(manager, ["kiosk.access", "items.create"])).toBe(true);
    expect(hasAnyPermission(manager, ["kiosk.access"])).toBe(false);
  });

  it("hasAllPermissions needs every one", () => {
    expect(hasAllPermissions(manager, ["items.read", "dashboard.read"])).toBe(true);
    expect(hasAllPermissions(manager, ["items.read", "kiosk.access"])).toBe(false);
  });

  it("hasRole checks role names", () => {
    expect(hasRole(manager, "manager")).toBe(true);
    expect(hasRole(manager, "admin")).toBe(false);
    expect(hasRole(null, "manager")).toBe(false);
  });
});

describe("canAccess", () => {
  const cashier = subject(["kiosk.access", "items.read"], ["cashier"]);

  it("passes an empty or missing rule", () => {
    expect(canAccess(cashier, undefined)).toBe(true);
    expect(canAccess(cashier, {})).toBe(true);
    expect(canAccess(null, undefined)).toBe(true);
  });

  it("requires every condition of the rule", () => {
    expect(canAccess(cashier, { permission: "items.read", roles: ["cashier"] })).toBe(true);
    expect(canAccess(cashier, { permission: "items.read", roles: ["admin"] })).toBe(false);
    expect(canAccess(cashier, { anyPermission: ["items.update", "kiosk.access"] })).toBe(true);
    expect(canAccess(cashier, { allPermissions: ["items.read", "items.update"] })).toBe(false);
  });

  it("ignores empty lists instead of denying", () => {
    expect(canAccess(cashier, { anyPermission: [], roles: [] })).toBe(true);
  });
});

describe("resolveRolePermissions", () => {
  it("merges the permissions of every role without duplicates", () => {
    const result = resolveRolePermissions(["manager", "auditor", "unknown"], {
      manager: ["items.*", "dashboard.read"],
      auditor: ["*.read", "dashboard.read"],
    });
    expect(result).toEqual(["items.*", "dashboard.read", "*.read"]);
  });
});

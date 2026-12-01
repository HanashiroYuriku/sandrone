import { LayoutDashboardIcon, type LucideIcon, PackageIcon, StoreIcon } from "lucide-react";

import type { MessageKey } from "@/lib/i18n/translate";
import { type AccessRule, type AccessSubject, canAccess } from "@/lib/permissions";

export interface NavItem {
  /** Message key of the page name (see src/lib/i18n/messages). */
  title: MessageKey;
  href: string;
  icon: LucideIcon;
  /** Message key of the line shown in the command palette. */
  description?: MessageKey;
  /** Extra search terms for the command palette, in every supported language. */
  keywords?: readonly string[];
  /** Hidden from users who don't pass the rule. The page must still guard itself. */
  access?: AccessRule;
}

export interface NavGroup {
  /** Message key of the group heading. */
  title: MessageKey;
  items: readonly NavItem[];
}

/**
 * The app menu. The sidebar, breadcrumbs, command palette and post-login redirect
 * all read from here, so adding a page usually means adding one entry.
 */
export const navigation: readonly NavGroup[] = [
  {
    title: "nav.groups.overview",
    items: [
      {
        title: "nav.dashboard.title",
        href: "/dashboard",
        icon: LayoutDashboardIcon,
        description: "nav.dashboard.description",
        keywords: ["home", "analytics", "kpi", "reports", "beranda", "analitik", "laporan"],
        access: { permission: "dashboard.read" },
      },
    ],
  },
  {
    title: "nav.groups.operations",
    items: [
      {
        title: "nav.items.title",
        href: "/items",
        icon: PackageIcon,
        description: "nav.items.description",
        keywords: [
          "products",
          "inventory",
          "catalog",
          "stock",
          "barang",
          "produk",
          "katalog",
          "stok",
        ],
        access: { permission: "items.read" },
      },
      {
        title: "nav.kiosk.title",
        href: "/kiosk",
        icon: StoreIcon,
        description: "nav.kiosk.description",
        keywords: ["pos", "cashier", "checkout", "sale", "kasir", "penjualan", "bayar"],
        access: { permission: "kiosk.access" },
      },
    ],
  },
];

/** Groups and items the subject may see; empty groups are dropped. */
export function filterNavigation(
  groups: readonly NavGroup[],
  subject: AccessSubject | null,
): NavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccess(subject, item.access)),
    }))
    .filter((group) => group.items.length > 0);
}

function matchesPath(pathname: string, href: string): boolean {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return normalized === href || normalized.startsWith(`${href}/`);
}

/** The menu entry for the current path, preferring the most specific href. */
export function findNavItem(pathname: string): NavItem | undefined {
  let best: NavItem | undefined;
  for (const group of navigation) {
    for (const item of group.items) {
      if (matchesPath(pathname, item.href) && item.href.length > (best?.href.length ?? -1)) {
        best = item;
      }
    }
  }
  return best;
}

export function isNavItemActive(pathname: string, href: string): boolean {
  return matchesPath(pathname, href);
}

/** Where to send a user after login: the first page they're allowed to open. */
export function getHomeHref(subject: AccessSubject | null): string | undefined {
  return filterNavigation(navigation, subject)[0]?.items[0]?.href;
}

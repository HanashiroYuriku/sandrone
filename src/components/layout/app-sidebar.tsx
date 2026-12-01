"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Brand } from "@/components/layout/brand";
import { NavUser } from "@/components/layout/nav-user";
import { TenantSwitcher } from "@/components/layout/tenant-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { env } from "@/config/env";
import { filterNavigation, isNavItemActive, navigation } from "@/config/navigation";
import { useSession } from "@/features/auth/hooks";
import { useTranslations } from "@/lib/i18n/react";

export function AppSidebar() {
  const pathname = usePathname();
  const { subject } = useSession();
  const { isMobile, setOpenMobile } = useSidebar();
  const groups = useMemo(() => filterNavigation(navigation, subject), [subject]);
  const { t } = useTranslations();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        {env.NEXT_PUBLIC_MULTI_TENANT ? (
          <TenantSwitcher />
        ) : (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <Link href="/">
                  <Brand />
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupLabel>{t(group.title)}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                const active = isNavItemActive(pathname, item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={t(item.title)}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        // Close the mobile drawer after navigating.
                        onClick={() => {
                          if (isMobile) setOpenMobile(false);
                        }}
                      >
                        <item.icon aria-hidden />
                        <span>{t(item.title)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

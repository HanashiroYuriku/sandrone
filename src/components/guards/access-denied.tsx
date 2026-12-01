"use client";

import Link from "next/link";
import { ShieldXIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useTranslations } from "@/lib/i18n/react";

interface AccessDeniedProps {
  /** Overrides the default, translated title. */
  title?: string;
  description?: string;
}

/** Page-level fallback for `<PermissionGuard>` when a user opens a page they can't use. */
export function AccessDenied({ title, description }: AccessDeniedProps) {
  const { t } = useTranslations();
  return (
    <Empty className="min-h-[60vh]">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldXIcon />
        </EmptyMedia>
        <EmptyTitle>{title ?? t("accessDenied.title")}</EmptyTitle>
        <EmptyDescription>{description ?? t("accessDenied.description")}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link href="/">{t("accessDenied.home")}</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

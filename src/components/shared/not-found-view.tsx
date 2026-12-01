"use client";

import { useEffect } from "react";
import Link from "next/link";
import { FileQuestionMarkIcon, HouseIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { siteConfig } from "@/config/site";
import { useTranslations } from "@/lib/i18n/react";

/** Body of the 404 page, in the active language. */
export function NotFoundView() {
  const { t } = useTranslations();

  useEffect(() => {
    document.title = `${t("notFound.title")} · ${siteConfig.shortName}`;
  }, [t]);

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileQuestionMarkIcon />
          </EmptyMedia>
          <EmptyTitle>{t("notFound.title")}</EmptyTitle>
          <EmptyDescription>{t("notFound.description")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/">
              <HouseIcon aria-hidden />
              {t("common.goHome")}
            </Link>
          </Button>
        </EmptyContent>
      </Empty>
    </main>
  );
}

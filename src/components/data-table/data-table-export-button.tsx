"use client";

import { useState } from "react";
import { DownloadIcon, LoaderCircleIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getErrorMessage } from "@/lib/api-client";
import { EXPORT_FORMAT_LABELS, type ExportFormat } from "@/lib/export";
import { useTranslations } from "@/lib/i18n/react";

interface DataTableExportButtonProps {
  /**
   * Builds and downloads the file, usually with `exportRows(format, rows, columns, …)`
   * from `@/lib/export`. To export every matching row (not just the current page), fetch
   * them here first.
   */
  onExport: (format: ExportFormat) => unknown;
  /** One format renders a plain button; several (the default) render a menu. */
  formats?: readonly ExportFormat[];
  label?: string;
  disabled?: boolean;
}

/** Export trigger with a pending state; a failed export shows an error toast. */
export function DataTableExportButton({
  onExport,
  formats = ["csv", "xlsx", "pdf"],
  label,
  disabled = false,
}: DataTableExportButtonProps) {
  const [pending, setPending] = useState(false);
  const { t } = useTranslations();
  const text = label ?? t("export.label");

  async function run(format: ExportFormat) {
    setPending(true);
    try {
      await onExport(format);
    } catch (error) {
      toast.error(t("export.failed"), { description: getErrorMessage(error) });
    } finally {
      setPending(false);
    }
  }

  const icon = pending ? (
    <LoaderCircleIcon aria-hidden className="animate-spin" />
  ) : (
    <DownloadIcon aria-hidden />
  );
  const [onlyFormat] = formats;

  if (formats.length <= 1 && onlyFormat) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled={disabled || pending}
        aria-busy={pending || undefined}
        onClick={() => void run(onlyFormat)}
      >
        {icon}
        <span className="hidden sm:inline">{text}</span>
        <span className="sr-only sm:hidden">{text}</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || pending}
          aria-busy={pending || undefined}
        >
          {icon}
          <span className="hidden sm:inline">{text}</span>
          <span className="sr-only sm:hidden">{text}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {formats.map((format) => (
          <DropdownMenuItem key={format} onSelect={() => void run(format)}>
            {t(EXPORT_FORMAT_LABELS[format])}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

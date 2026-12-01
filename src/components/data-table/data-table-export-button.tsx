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

export type ExportFormat = "csv" | "xlsx";

const FORMAT_LABELS: Record<ExportFormat, string> = {
  csv: "CSV (.csv)",
  xlsx: "Excel (.xlsx)",
};

interface DataTableExportButtonProps {
  /**
   * Builds and downloads the file. Usually fetches every matching row (not just the
   * current page) and calls `exportCsv` from `@/lib/export`. For "xlsx", plug in a
   * spreadsheet library; the template ships CSV only.
   */
  onExport: (format: ExportFormat) => unknown;
  /** One format renders a plain button; several render a menu. */
  formats?: readonly ExportFormat[];
  label?: string;
  disabled?: boolean;
}

/** Export trigger with a pending state; a failed export shows an error toast. */
export function DataTableExportButton({
  onExport,
  formats = ["csv"],
  label = "Export",
  disabled = false,
}: DataTableExportButtonProps) {
  const [pending, setPending] = useState(false);

  async function run(format: ExportFormat) {
    setPending(true);
    try {
      await onExport(format);
    } catch (error) {
      toast.error("Export failed", { description: getErrorMessage(error) });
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
        <span className="hidden sm:inline">{label}</span>
        <span className="sr-only sm:hidden">{label}</span>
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
          <span className="hidden sm:inline">{label}</span>
          <span className="sr-only sm:hidden">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {formats.map((format) => (
          <DropdownMenuItem key={format} onSelect={() => void run(format)}>
            {FORMAT_LABELS[format]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

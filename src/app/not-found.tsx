import type { Metadata } from "next";

import { NotFoundView } from "@/components/shared/not-found-view";

export const metadata: Metadata = {
  title: "Page not found",
};

/** 404 for unmatched URLs. The page stays a Server Component; its text is translated client-side. */
export default function NotFound() {
  return <NotFoundView />;
}

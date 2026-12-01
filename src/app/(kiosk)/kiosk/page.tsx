import { Suspense } from "react";
import type { Metadata } from "next";

import { AccessDenied } from "@/components/guards/access-denied";
import { PermissionGuard } from "@/components/guards/permission-guard";
import { KioskSplitView } from "@/components/layout/kiosk-split-view";
import { CartPanel } from "@/features/kiosk/components/cart-panel";
import { ProductCatalog } from "@/features/kiosk/components/product-catalog";

export const metadata: Metadata = {
  title: "Kiosk",
};

export default function KioskPage() {
  return (
    <PermissionGuard permission="kiosk.access" fallback={<AccessDenied />}>
      <KioskSplitView asideLabel="kiosk.cart.title" aside={<CartPanel />}>
        {/* The catalog reads `?category=`; Suspense lets the static page prerender. */}
        <Suspense>
          <ProductCatalog />
        </Suspense>
      </KioskSplitView>
    </PermissionGuard>
  );
}

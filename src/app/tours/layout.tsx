import { Suspense, type ReactNode } from "react";
import { CardSkeleton } from "@/components/CardSkeleton";
import { ToursCatalogProvider, type TourCatalog } from "@/lib/swr";
import { cachedTourCatalog } from "@/lib/cachedPublic";

export default function ToursLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12"><CardSkeleton /></div>}>
      <ToursLayoutBody>{children}</ToursLayoutBody>
    </Suspense>
  );
}

async function ToursLayoutBody({ children }: { children: ReactNode }) {
  let catalog: TourCatalog = { tours: [], collections: [], error: "Could not load this list. Please try again." };
  try {
    catalog = await cachedTourCatalog();
  } catch (error) {
    catalog = {
      tours: [],
      collections: [],
      error: error instanceof Error ? error.message : catalog.error,
    };
  }
  return <ToursCatalogProvider catalog={catalog}>{children}</ToursCatalogProvider>;
}

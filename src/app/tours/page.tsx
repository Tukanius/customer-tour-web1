import type { Metadata } from "next";
import { ToursBrowser } from "@/components/ToursBrowser";
import { uiCopy } from "@/data/uiCopy";

export const metadata: Metadata = {
  title: uiCopy.tours.title,
  description: uiCopy.tours.lede,
  alternates: { canonical: "/tours" },
};

export default function ToursPage() {
  return <ToursBrowser activeSlug={null} title={uiCopy.tours.title} lede={uiCopy.tours.lede} />;
}

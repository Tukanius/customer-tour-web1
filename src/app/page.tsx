import { Suspense } from "react";
import { StatusCard } from "@/components/CatalogCard";
import { HomeFallback, HomeSections } from "@/components/HomeSections";
import { Hero } from "@/components/Hero";
import { uiCopy } from "@/data/uiCopy";
import { getHero } from "@/lib/hero";
import { getHomepage } from "@/lib/homepage";

export default function Home() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const layout = await getHomepage();
  if (layout.status === "error") {
    return (
      <>
        <Hero />
        <section className="relative z-[1] border-t border-line bg-canvas py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <StatusCard title={uiCopy.status.unreachable} body={layout.message} />
          </div>
        </section>
      </>
    );
  }
  const hero = layout.sections.some((section) => section.type === "hero") ? await getHero() : null;
  return (
    <HomeSections
      sections={layout.sections}
      slides={hero?.slides || []}
      slideDurationMs={hero?.slideDurationMs || 5000}
    />
  );
}

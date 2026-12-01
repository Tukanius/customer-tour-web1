import Link from "next/link";
import { AboutSection } from "@/components/AboutSection";
import { CardSkeleton } from "@/components/CardSkeleton";
import { CatalogGrid, EmptyCatalog } from "@/components/CatalogGrids";
import { StatusCard } from "@/components/CatalogCard";
import { ContactSection } from "@/components/ContactSection";
import { Hero } from "@/components/Hero";
import { uiCopy } from "@/data/uiCopy";
import type { HeroSlide } from "@/lib/hero";
import type { HomeSection } from "@/lib/homepage";
import type { CatalogItem, CatalogKind } from "@/types/catalog";

const COPY = {
  destinations: { title: uiCopy.destinations.title, lede: uiCopy.destinations.lede, more: uiCopy.destinations.more, href: "/destinations" },
  vehicles: { title: uiCopy.cars.title, lede: uiCopy.cars.lede, more: uiCopy.cars.more, href: "/car-rent" },
} as const;

export function HomeSections({
  sections,
  slides,
  slideDurationMs,
}: {
  sections: HomeSection[];
  slides: HeroSlide[];
  slideDurationMs: number;
}) {
  return (
    <>
      {sections.map((section) => {
        if (section.type === "hero") {
          return <Hero key={section.id} slides={slides} slideDurationMs={slideDurationMs} title={section.title} lede={section.description} />;
        }
        if (section.type === "about") {
          return (
            <div key={section.id} className="relative z-[1] border-t border-line">
              <AboutSection title={section.title} lede={section.description} embedded />
            </div>
          );
        }
        if (section.type === "contact") {
          return (
            <div key={section.id} className="relative z-[1] border-t border-line bg-canvas">
              <ContactSection title={section.title} lede={section.description} embedded />
            </div>
          );
        }
        if (section.type === "collection") {
          return (
            <CatalogSection
              key={section.id}
              id={`collection-${section.collectionId}`}
              title={section.title}
              lede={section.description || ""}
              moreHref={section.showMore ? `/collections/${section.collectionId}` : undefined}
              moreLabel={section.showMore ? uiCopy.collections.more : undefined}
              items={section.items}
              kind="tours"
              emptyBody={uiCopy.collections.empty}
            />
          );
        }
        const copy = COPY[section.type];
        return (
          <CatalogSection
            key={section.id}
            id={section.type === "vehicles" ? "car-rental" : section.type}
            title={section.title || copy.title}
            lede={section.description || copy.lede}
            moreHref={copy.href}
            moreLabel={copy.more}
            items={section.items}
            kind={section.type}
          />
        );
      })}
    </>
  );
}

function CatalogSection({
  id,
  title,
  lede,
  moreHref,
  moreLabel,
  items,
  kind,
  emptyBody,
}: {
  id: string;
  title: string;
  lede: string;
  moreHref?: string;
  moreLabel?: string;
  items: CatalogItem[];
  kind: CatalogKind;
  emptyBody?: string;
}) {
  return (
    <section id={id} className="relative z-[1] border-t border-line bg-canvas py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl tracking-tight text-ink sm:text-4xl">{title}</h2>
            {lede ? <p className="mt-2 max-w-xl text-muted">{lede}</p> : null}
          </div>
          {moreHref && moreLabel ? (
            <Link href={moreHref} className="btn-secondary">
              {moreLabel}
            </Link>
          ) : null}
        </div>
        <div className="mt-10">
          {items.length === 0 ? (
            emptyBody ? <StatusCard title={uiCopy.status.emptyTitle} body={emptyBody} /> : <EmptyCatalog kind={kind} />
          ) : (
            <CatalogGrid items={items} kind={kind} />
          )}
        </div>
      </div>
    </section>
  );
}

export function HomeFallback() {
  return (
    <>
      <div className="min-h-[78vh] bg-[linear-gradient(160deg,#0284c7_0%,#38bdf8_42%,#e0f2fe_100%)] md:min-h-[88vh]" />
      <section className="relative z-[1] border-t border-line bg-canvas py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="h-8 w-48 animate-pulse rounded bg-mist" />
          <div className="mt-10">
            <CardSkeleton />
          </div>
        </div>
      </section>
    </>
  );
}

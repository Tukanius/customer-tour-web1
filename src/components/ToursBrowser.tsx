"use client";

import { useEffect, useState } from "react";
import { CatalogCard, StatusCard } from "@/components/CatalogCard";
import { EmptyCatalog } from "@/components/CatalogGrids";
import { catalogGridClass } from "@/components/CardSkeleton";
import { uiCopy } from "@/data/uiCopy";
import { useTourCatalog } from "@/lib/swr";
import type { CatalogItem } from "@/types/catalog";

const PAGE_SIZE = 9;
const OBJECT_ID = /^[a-f\d]{24}$/i;

export function ToursBrowser({
  activeSlug,
  title,
  lede,
}: {
  activeSlug: string | null;
  title: string;
  lede?: string;
}) {
  const catalog = useTourCatalog();
  const [slug, setSlug] = useState(activeSlug);
  const [count, setCount] = useState(PAGE_SIZE);
  const active = catalog.collections.find((collection) => collection.slug === slug) || null;
  const heading = active?.name || title;
  const intro = active ? active.description : lede;

  useEffect(() => {
    const onPop = () => {
      const match = window.location.pathname.match(/^\/tours\/([^/]+)$/);
      const next = match && !OBJECT_ID.test(match[1]) ? decodeURIComponent(match[1]) : null;
      setSlug(next);
      setCount(PAGE_SIZE);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const select = (next: string | null) => {
    setSlug(next);
    setCount(PAGE_SIZE);
    const href = next ? `/tours/${next}` : "/tours";
    window.history.pushState(null, "", href);
  };

  const byId = new Map(catalog.tours.map((tour) => [tour.id, tour]));
  const seen = new Set<string>();
  const items = (active ? active.tourIds.map((id) => byId.get(id)) : catalog.tours).filter((tour): tour is CatalogItem => {
    if (!tour || seen.has(tour.id)) return false;
    seen.add(tour.id);
    return true;
  });
  const visible = items.slice(0, count);

  if (catalog.error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <StatusCard title={uiCopy.status.unreachable} body={catalog.error} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <h1 className="font-display text-4xl tracking-tight text-ink sm:text-5xl">{heading}</h1>
      {intro ? <p className="mt-4 max-w-2xl text-muted leading-7">{intro}</p> : null}
      <div className="mt-6 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label={uiCopy.collections.tabs}>
        <div className="flex w-max min-w-full gap-2">
          <TabButton selected={!active} onClick={() => select(null)}>
            {uiCopy.collections.all}
          </TabButton>
          {catalog.collections.map((collection) => (
            <TabButton key={collection.slug} selected={collection.slug === active?.slug} onClick={() => select(collection.slug)}>
              {collection.name}
            </TabButton>
          ))}
        </div>
      </div>
      <div className="mt-8">
        {items.length === 0 ? (
          active ? <StatusCard title={uiCopy.status.emptyTitle} body={uiCopy.collections.empty} /> : <EmptyCatalog kind="tours" />
        ) : (
          <>
            <ul className={catalogGridClass}>
              {visible.map((item) => (
                <li key={item.id}>
                  <CatalogCard item={item} kind="tours" />
                </li>
              ))}
            </ul>
            {count < items.length ? (
              <div className="mt-8 flex justify-center">
                <button type="button" className="btn-secondary" onClick={() => setCount((value) => value + PAGE_SIZE)}>
                  {uiCopy.collections.loadMore}
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function TabButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
        selected ? "bg-ocean text-white" : "bg-paper text-ink ring-1 ring-line hover:bg-mist"
      }`}
    >
      {children}
    </button>
  );
}

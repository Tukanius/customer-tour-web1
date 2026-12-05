"use client";

import Link from "next/link";
import { useState } from "react";
import { CatalogCard, StatusCard } from "@/components/CatalogCard";
import { uiCopy } from "@/data/uiCopy";
import type { HomeSection } from "@/lib/homepage";

type ToursSection = Extract<HomeSection, { type: "tours" }>;

export function HomeTours({ section }: { section: ToursSection }) {
  const initial = section.collections.find((tab) => tab.slug === section.defaultSlug) || section.collections[0];
  const [slug, setSlug] = useState(initial?.slug || "");
  const active = section.collections.find((tab) => tab.slug === slug) || initial;
  const items = (active?.items || []).slice(0, 3);

  return (
    <section id="tours" className="relative z-[1] border-t border-line bg-canvas py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl tracking-tight text-ink sm:text-4xl">{section.title}</h2>
        {section.description ? <p className="mt-2 max-w-2xl text-muted">{section.description}</p> : null}
        <div className="mt-6 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label={uiCopy.collections.tabs}>
          <div className="flex w-max min-w-full gap-2">
            {section.collections.map((tab) => {
              const selected = tab.slug === active?.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSlug(tab.slug)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                    selected ? "bg-ocean text-white" : "bg-paper text-ink ring-1 ring-line hover:bg-mist"
                  }`}
                >
                  {tab.name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-8">
          {items.length === 0 ? (
            <StatusCard title={uiCopy.status.emptyTitle} body={uiCopy.collections.empty} />
          ) : (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-3 [&>li]:h-full [&>li>article]:h-full">
              {items.map((item) => (
                <li key={item.id}>
                  <CatalogCard item={item} kind="tours" />
                </li>
              ))}
            </ul>
          )}
        </div>
        {section.showViewAll && active?.slug ? (
          <div className="mt-8 flex justify-center">
            <Link href={`/tours/${active.slug}`} className="btn-secondary">
              {uiCopy.collections.more}
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/CardSkeleton";
import { StatusCard } from "@/components/CatalogCard";
import { TourGrid } from "@/components/CatalogGrids";
import { uiCopy } from "@/data/uiCopy";
import { ApiDownError } from "@/lib/api";
import { getCollection } from "@/lib/homepage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const collection = await getCollection(id);
    if (!collection) return { title: uiCopy.collections.missing };
    return { title: collection.name, description: collection.description || collection.name };
  } catch {
    return { title: uiCopy.tours.title };
  }
}

export default function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12"><CardSkeleton /></div>}>
      <CollectionBody params={params} />
    </Suspense>
  );
}

async function CollectionBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let collection;
  try {
    collection = await getCollection(id);
  } catch (error) {
    if (error instanceof ApiDownError) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-16">
          <StatusCard title={uiCopy.status.unreachable} body={error.message} />
        </div>
      );
    }
    throw error;
  }
  if (!collection) notFound();

  return (
    <article className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {collection.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={collection.coverUrl} alt="" className="mb-8 h-56 w-full rounded-3xl object-cover sm:h-72" />
      ) : null}
      <h1 className="font-display text-4xl tracking-tight text-ink sm:text-5xl">{collection.name}</h1>
      {collection.description ? (
        <p className="mt-4 max-w-2xl text-muted leading-7">{collection.description}</p>
      ) : null}
      <div className="mt-10">
        {collection.items.length === 0 ? (
          <StatusCard title={uiCopy.status.emptyTitle} body={uiCopy.collections.empty} />
        ) : (
          <TourGrid items={collection.items} />
        )}
      </div>
    </article>
  );
}

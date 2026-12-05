"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import useSWR, { SWRConfig } from "swr";
import { API_URL } from "@/lib/api";
import { listTours } from "@/lib/catalog";
import { listPublicCollections, type PublicCollectionNav } from "@/lib/homepage";
import type { CatalogItem } from "@/types/catalog";

export const publicSwr = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  dedupingInterval: 30000,
  keepPreviousData: true,
  errorRetryCount: 1,
};

export type TourCatalog = {
  tours: CatalogItem[];
  collections: PublicCollectionNav[];
  error: string;
};

const EMPTY_CATALOG: TourCatalog = { tours: [], collections: [], error: "" };

function asCatalog(value: Partial<TourCatalog> | null | undefined): TourCatalog {
  return {
    tours: Array.isArray(value?.tours) ? value.tours : [],
    collections: Array.isArray(value?.collections) ? value.collections : [],
    error: typeof value?.error === "string" ? value.error : "",
  };
}

/** Loads the published tours and collection navigation from the API. */
export async function fetchTourCatalog(): Promise<TourCatalog> {
  const [tours, collections] = await Promise.all([listTours(), listPublicCollections()]);
  if (tours.status === "error") throw new Error(tours.message);
  return {
    tours: tours.status === "ok" ? tours.items : [],
    collections: Array.isArray(collections) ? collections : [],
    error: "",
  };
}

const CatalogContext = createContext<TourCatalog | null>(null);

export function PublicSwr({ children }: { children: ReactNode }) {
  return <SWRConfig value={publicSwr}>{children}</SWRConfig>;
}

export function ToursCatalogProvider({ catalog, children }: { catalog: TourCatalog; children: ReactNode }) {
  const value = useMemo(() => asCatalog(catalog), [catalog]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useTourCatalog() {
  const fallback = useContext(CatalogContext);
  const signature = JSON.stringify(fallback ?? null);
  const { data, mutate } = useSWR<TourCatalog>("pub:tour-catalog", fetchTourCatalog, {
    fallbackData: fallback ?? undefined,
    revalidateOnMount: false,
    revalidateIfStale: false,
  });

  useEffect(() => {
    if (!fallback) return;
    void mutate(fallback, { revalidate: false });
  }, [fallback, mutate, signature]);

  return asCatalog(data ?? fallback ?? EMPTY_CATALOG);
}

export function usePublicJson<T>(key: string | null, path: string) {
  return useSWR(key, async () => {
    const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" } });
    const json = await res.json().catch(() => null);
    if (!res.ok || json == null) throw new Error("missing");
    return json as T;
  });
}

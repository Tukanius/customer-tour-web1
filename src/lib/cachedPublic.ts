import { cacheLife } from "next/cache";
import { listTours } from "@/lib/catalog";
import { getHero } from "@/lib/hero";
import { getCollection, getHomepage, listPublicCollections } from "@/lib/homepage";

const fresh = { stale: 30, revalidate: 30, expire: 300 };

export async function cachedHomepage() {
  "use cache";
  cacheLife(fresh);
  return getHomepage();
}

export async function cachedHero() {
  "use cache";
  cacheLife(fresh);
  return getHero();
}

export async function cachedTourCatalog() {
  "use cache";
  cacheLife(fresh);
  try {
    const [tours, collections] = await Promise.all([listTours(), listPublicCollections()]);
    return {
      tours: tours.status === "ok" ? tours.items : [],
      collections,
      error: tours.status === "error" ? tours.message : "",
    };
  } catch (error) {
    return {
      tours: [],
      collections: [],
      error: error instanceof Error ? error.message : "Could not load this list. Please try again.",
    };
  }
}

export async function cachedCollection(id: string) {
  "use cache";
  cacheLife(fresh);
  return getCollection(id);
}

import { API_URL, ApiDownError, apiGetJson } from "@/lib/api";
import { mapCatalogItem } from "@/lib/catalog";
import type { CatalogItem } from "@/types/catalog";

export type HomeSection =
  | { id: string; type: "hero"; title?: string; description?: string }
  | { id: string; type: "destinations"; title?: string; description?: string; items: CatalogItem[] }
  | { id: string; type: "vehicles"; title?: string; description?: string; items: CatalogItem[] }
  | {
      id: string;
      type: "tours";
      title: string;
      description?: string;
      showViewAll: boolean;
      defaultSlug: string | null;
      collections: HomeTourTab[];
    }
  | { id: string; type: "about"; title?: string; description?: string }
  | { id: string; type: "contact"; title?: string; description?: string };

export type HomeTourTab = {
  slug: string;
  name: string;
  items: CatalogItem[];
};

export type PublicCollectionNav = {
  id: string;
  slug: string;
  name: string;
  description?: string;
  tourIds: string[];
};

export type HomepageResult =
  | { status: "ok"; sections: HomeSection[] }
  | { status: "error"; message: string };

export type CollectionPage = {
  id: string;
  slug: string;
  name: string;
  description?: string;
  coverUrl?: string;
  items: CatalogItem[];
};

function text(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function mediaUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !raw) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/")) return `${API_URL}${raw}`;
  return undefined;
}

function itemsOf(rows: unknown, kind: "tours" | "destinations" | "vehicles"): CatalogItem[] {
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  return rows
    .map((row) => (row && typeof row === "object" ? mapCatalogItem(row as Record<string, unknown>, kind) : null))
    .filter((item): item is CatalogItem => {
      if (!item || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
}

function mapSection(row: Record<string, unknown>): HomeSection | null {
  const id = text(row.id);
  const type = text(row.type);
  if (!id || !type) return null;
  const title = text(row.title);
  const description = text(row.description);
  if (type === "hero" || type === "about" || type === "contact") {
    return { id, type, title, description };
  }
  if (type === "destinations" || type === "vehicles") {
    const key = type === "destinations" ? "destinations" : "vehicles";
    return { id, type, title, description, items: itemsOf(row[key], type) };
  }
  if (type === "tours") {
    const collections = Array.isArray(row.collections) ? row.collections : [];
    const tabs: HomeTourTab[] = collections.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const bag = entry as Record<string, unknown>;
      const slug = text(bag.slug);
      const name = text(bag.name);
      if (!slug || !name) return [];
      return [{ slug, name, items: itemsOf(bag.tours, "tours").slice(0, 3) }];
    });
    if (!tabs.length) return null;
    const requested = text(row.defaultSlug);
    return {
      id,
      type,
      title: title || "Our Tours",
      description,
      showViewAll: row.showViewAll !== false,
      defaultSlug: tabs.some((tab) => tab.slug === requested) ? requested || null : tabs[0].slug,
      collections: tabs,
    };
  }
  return null;
}

export async function getHomepage(): Promise<HomepageResult> {
  if (!API_URL) {
    return { status: "error", message: "Could not load this list. Please try again." };
  }
  try {
    const { res, json } = await apiGetJson("/pub/homepage");
    if (!res.ok) {
      return { status: "error", message: json?.message || "Could not load this list. Please try again." };
    }
    const rows = json && typeof json === "object" && Array.isArray(json.sections) ? json.sections : [];
    const sections = rows
      .map((row: unknown) => (row && typeof row === "object" ? mapSection(row as Record<string, unknown>) : null))
      .filter((section: HomeSection | null): section is HomeSection => section != null);
    return { status: "ok", sections };
  } catch (error) {
    if (error instanceof ApiDownError) return { status: "error", message: error.message };
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Could not load this list. Please try again.",
    };
  }
}

export async function getCollection(id: string): Promise<CollectionPage | null> {
  const { res, json } = await apiGetJson(`/pub/tour-collections/${encodeURIComponent(id)}`);
  if (res.status === 404) return null;
  if (!res.ok || !json || typeof json !== "object") {
    throw new Error(json?.message || "Could not load this list. Please try again.");
  }
  const row = json as Record<string, unknown>;
  const name = text(row.name);
  const collectionId = text(row._id) || id;
  if (!name) return null;
  const cover = row.coverImage;
  const coverUrl =
    cover && typeof cover === "object" ? mediaUrl((cover as { url?: unknown }).url) : undefined;
  return {
    id: collectionId,
    slug: text(row.slug) || "",
    name,
    description: text(row.description),
    coverUrl,
    items: itemsOf(row.tours, "tours"),
  };
}

export async function listPublicCollections(): Promise<PublicCollectionNav[]> {
  const { res, json } = await apiGetJson("/pub/tour-collections");
  if (!res.ok || !Array.isArray(json)) {
    throw new Error(json?.message || "Could not load this list. Please try again.");
  }
  return json.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const row = entry as Record<string, unknown>;
    const slug = text(row.slug);
    const name = text(row.name);
    const id = text(row._id) || slug;
    if (!id || !slug || !name) return [];
    const tourIds = Array.isArray(row.tourIds) ? row.tourIds.map((value) => String(value)).filter(Boolean) : [];
    return [{ id, slug, name, description: text(row.description), tourIds: [...new Set(tourIds)] }];
  });
}

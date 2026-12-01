import { API_URL, ApiDownError, apiGetJson } from "@/lib/api";
import { mapCatalogItem } from "@/lib/catalog";
import type { CatalogItem } from "@/types/catalog";

export type HomeSection =
  | { id: string; type: "hero"; title?: string; description?: string }
  | { id: string; type: "destinations"; title?: string; description?: string; items: CatalogItem[] }
  | { id: string; type: "vehicles"; title?: string; description?: string; items: CatalogItem[] }
  | {
      id: string;
      type: "collection";
      title: string;
      description?: string;
      collectionId: string;
      showMore: boolean;
      items: CatalogItem[];
    }
  | { id: string; type: "about"; title?: string; description?: string }
  | { id: string; type: "contact"; title?: string; description?: string };

export type HomepageResult =
  | { status: "ok"; sections: HomeSection[] }
  | { status: "error"; message: string };

export type CollectionPage = {
  id: string;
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
  return rows
    .map((row) => (row && typeof row === "object" ? mapCatalogItem(row as Record<string, unknown>, kind) : null))
    .filter((item): item is CatalogItem => item != null);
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
  if (type === "collection") {
    const collection = row.collection;
    if (!collection || typeof collection !== "object") return null;
    const bag = collection as Record<string, unknown>;
    const collectionId = text(bag._id) || text(bag.id);
    const name = text(bag.name);
    if (!collectionId || !name) return null;
    return {
      id,
      type,
      title: title || name,
      description: description || text(bag.description),
      collectionId,
      showMore: bag.showMore !== false,
      items: itemsOf(bag.tours, "tours"),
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
    name,
    description: text(row.description),
    coverUrl,
    items: itemsOf(row.tours, "tours"),
  };
}

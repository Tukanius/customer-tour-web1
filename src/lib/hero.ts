import { API_URL, apiGetJson } from "@/lib/api";

export type HeroSlide = { url: string };

const DEFAULT_DURATION_MS = 5000;

function absoluteUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/")) return `${API_URL}${raw}`;
  return undefined;
}

export async function getHero(): Promise<{ slides: HeroSlide[]; slideDurationMs: number }> {
  try {
    const { res, json } = await apiGetJson("/pub/hero");
    if (!res.ok || !json || typeof json !== "object") {
      return { slides: [], slideDurationMs: DEFAULT_DURATION_MS };
    }
    const body = json as { slideDurationMs?: unknown; slides?: unknown };
    const slides = Array.isArray(body.slides)
      ? body.slides.flatMap((slide) => {
          const url = absoluteUrl(slide && typeof slide === "object" ? (slide as { url?: unknown }).url : undefined);
          return url ? [{ url }] : [];
        })
      : [];
    const duration = Number(body.slideDurationMs);
    return {
      slides,
      slideDurationMs: Number.isFinite(duration) && duration >= 1000 ? duration : DEFAULT_DURATION_MS,
    };
  } catch {
    return { slides: [], slideDurationMs: DEFAULT_DURATION_MS };
  }
}

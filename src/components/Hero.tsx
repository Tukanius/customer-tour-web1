"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { uiCopy } from "@/data/uiCopy";
import type { HeroSlide } from "@/lib/hero";

type Slider = {
  slides: HeroSlide[];
  active: number;
  reduceMotion: boolean;
  go: (next: number) => void;
  setIndex: (index: number) => void;
};

const SliderContext = createContext<Slider | null>(null);

function useHeroSlider(slides: HeroSlide[], slideDurationMs: number, enabled: boolean): Slider {
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const count = slides.length;
  const active = count === 0 ? 0 : index % count;

  const go = useCallback(
    (next: number) => {
      if (count < 2) return;
      setIndex((next + count) % count);
    },
    [count],
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduceMotion(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!enabled || count < 2 || reduceMotion) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((current) => (current + 1) % count);
    }, slideDurationMs);
    return () => window.clearInterval(timer);
  }, [count, enabled, reduceMotion, slideDurationMs, active]);

  return { slides, active, reduceMotion, go, setIndex };
}

function HeroBackdrop({
  slides,
  active,
  reduceMotion,
  className,
  overlay = true,
}: {
  slides: HeroSlide[];
  active: number;
  reduceMotion: boolean;
  className: string;
  overlay?: boolean;
}) {
  return (
    <div className={className}>
      {slides.length === 0 ? (
        <div className="h-full w-full bg-[linear-gradient(160deg,#0284c7_0%,#38bdf8_42%,#e0f2fe_100%)]" />
      ) : (
        slides.map((slide, slideIndex) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${slide.url}-${slideIndex}`}
            src={slide.url}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover ${reduceMotion ? "" : "transition-opacity duration-700 ease-in-out"} ${
              slideIndex === active ? "opacity-100" : "opacity-0"
            }`}
          />
        ))
      )}
      {overlay ? <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/25 to-ink/10" /> : null}
    </div>
  );
}

/** Sticky backdrop stays while homepage sections scroll over it, and ends with those sections. */
export function HomeHeroFrame({
  slides = [],
  slideDurationMs = 5000,
  children,
}: {
  slides?: HeroSlide[];
  slideDurationMs?: number;
  children: ReactNode;
}) {
  const slider = useHeroSlider(slides, slideDurationMs, true);
  return (
    <SliderContext.Provider value={slider}>
      <div className="relative" data-overscroll-hero="">
        <div className="hero-pin pointer-events-none sticky top-16 z-0 h-[78vh] sm:top-[4.25rem] md:h-[88vh]">
          <HeroBackdrop
            slides={slider.slides}
            active={slider.active}
            reduceMotion={slider.reduceMotion}
            className="absolute inset-0 overflow-hidden"
          />
        </div>
        <div className="relative z-[1] -mt-[78vh] md:-mt-[88vh]">{children}</div>
      </div>
    </SliderContext.Provider>
  );
}

export function Hero({
  slides = [],
  slideDurationMs = 5000,
  title,
  lede,
}: {
  slides?: HeroSlide[];
  slideDurationMs?: number;
  title?: string;
  lede?: string;
}) {
  const framed = useContext(SliderContext);
  const local = useHeroSlider(slides, slideDurationMs, !framed);
  const { slides: shown, active, reduceMotion, go, setIndex } = framed ?? local;
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const count = shown.length;

  return (
    <section
      className="relative min-h-[78vh] overflow-hidden md:min-h-[88vh]"
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("a, button")) return;
        swipe.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        if (!swipe.current || count < 2) return;
        const dx = event.clientX - swipe.current.x;
        const dy = event.clientY - swipe.current.y;
        swipe.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? active + 1 : active - 1);
      }}
    >
      {framed ? null : (
        <HeroBackdrop
          slides={shown}
          active={active}
          reduceMotion={reduceMotion}
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        />
      )}

      <div className="relative z-[1] mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-4 pb-16 pt-28 sm:px-6 md:min-h-[88vh] md:px-16 md:pb-24 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky">{uiCopy.hero.kicker}</p>
        <h1 className="mt-4 max-w-3xl font-display text-[2.35rem] leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
          {title?.trim() || uiCopy.hero.title}
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-white/85 sm:text-lg">{lede?.trim() || uiCopy.hero.lede}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/tours" className="btn-primary">
            {uiCopy.hero.tours}
          </Link>
          <Link
            href="/destinations"
            className="inline-flex min-h-11 items-center rounded-full border border-white/40 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20"
          >
            {uiCopy.hero.destinations}
          </Link>
        </div>
        {count > 1 ? (
          <div className="mt-8 flex gap-2" role="tablist" aria-label={uiCopy.hero.slides}>
            {shown.map((slide, slideIndex) => (
              <button
                key={`${slide.url}-${slideIndex}`}
                type="button"
                role="tab"
                aria-selected={slideIndex === active}
                aria-label={uiCopy.hero.slide(slideIndex + 1)}
                className={`h-1.5 rounded-full transition-all ${slideIndex === active ? "w-6 bg-white" : "w-1.5 bg-white/50"}`}
                onClick={() => setIndex(slideIndex)}
              />
            ))}
          </div>
        ) : null}
      </div>

      {count > 1 ? (
        <>
          <button
            type="button"
            aria-label={uiCopy.hero.prev}
            className="absolute left-3 top-1/2 z-[2] inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-2xl text-white backdrop-blur"
            onClick={() => go(active - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label={uiCopy.hero.next}
            className="absolute right-3 top-1/2 z-[2] inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-2xl text-white backdrop-blur"
            onClick={() => go(active + 1)}
          >
            ›
          </button>
        </>
      ) : null}
    </section>
  );
}

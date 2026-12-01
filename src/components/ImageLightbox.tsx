"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { uiCopy } from "@/data/uiCopy";
import type { CatalogImage } from "@/types/catalog";

interface LightboxContextValue {
  open: (images: CatalogImage[], index?: number) => void;
  close: () => void;
  isOpen: boolean;
}

const LightboxContext = createContext<LightboxContextValue | null>(null);

export function useLightbox() {
  const ctx = useContext(LightboxContext);
  if (!ctx) throw new Error("useLightbox must be used within LightboxProvider");
  return ctx;
}

export function useLightboxOptional() {
  return useContext(LightboxContext);
}

export function LightboxProvider({ children }: { children: ReactNode }) {
  const [images, setImages] = useState<CatalogImage[]>([]);
  const [index, setIndex] = useState(0);
  const open = useCallback((next: CatalogImage[], start = 0) => {
    if (next.length === 0) return;
    setImages(next);
    setIndex(Math.min(Math.max(start, 0), next.length - 1));
  }, []);
  const close = useCallback(() => setImages([]), []);
  const isOpen = images.length > 0;

  return (
    <LightboxContext.Provider value={{ open, close, isOpen }}>
      {children}
      {isOpen ? (
        <LightboxView images={images} index={index} onIndex={setIndex} onClose={close} />
      ) : null}
    </LightboxContext.Provider>
  );
}

function LightboxView({
  images,
  index,
  onIndex,
  onClose,
}: {
  images: CatalogImage[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const pinch = useRef<{ distance: number; scale: number } | null>(null);
  const current = images[index];
  const multiple = images.length > 1;

  const go = useCallback(
    (next: number) => {
      if (!multiple) return;
      onIndex((next + images.length) % images.length);
      setScale(1);
    },
    [images.length, multiple, onIndex],
  );

  useEffect(() => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    const y = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const previous = {
      htmlOverflow: html.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };
    html.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    closeRef.current?.focus();
    return () => {
      html.style.overflow = previous.htmlOverflow;
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.right = previous.right;
      body.style.width = previous.width;
      window.scrollTo(0, y);
      lastFocus.current?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        go(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(index - 1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [go, index, onClose]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setScale((value) => {
        const next = event.deltaY < 0 ? value * 1.08 : value / 1.08;
        return Math.min(4, Math.max(1, Number(next.toFixed(3))));
      });
    };
    frame.addEventListener("wheel", onWheel, { passive: false });
    return () => frame.removeEventListener("wheel", onWheel);
  }, []);

  if (!current) return null;

  const view = (
    <div
      className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={uiCopy.lightbox.label}
      onClick={onClose}
    >
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2 sm:right-5 sm:top-5">
        <button
          type="button"
          aria-label={scale > 1 ? uiCopy.lightbox.zoomOut : uiCopy.lightbox.zoomIn}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white"
          onClick={(event) => {
            event.stopPropagation();
            setScale((value) => (value > 1 ? 1 : 2));
          }}
        >
          <ZoomIcon />
        </button>
        <button
          ref={closeRef}
          type="button"
          aria-label={uiCopy.lightbox.close}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-2xl text-white"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
        >
          ×
        </button>
      </div>

      <div
        ref={frameRef}
        className="flex h-full w-full items-center justify-center overflow-hidden touch-none"
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          swipe.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => {
          if (!swipe.current) return;
          const dx = event.clientX - swipe.current.x;
          const dy = event.clientY - swipe.current.y;
          swipe.current = null;
          if (scale > 1 || pinch.current) return;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? index + 1 : index - 1);
        }}
        onTouchStart={(event) => {
          if (event.touches.length === 2) {
            pinch.current = {
              distance: pinchDistance(event.touches.item(0), event.touches.item(1)),
              scale,
            };
          }
        }}
        onTouchMove={(event) => {
          if (event.touches.length === 2 && pinch.current) {
            const ratio =
              pinchDistance(event.touches.item(0), event.touches.item(1)) / pinch.current.distance;
            setScale(Math.min(4, Math.max(1, pinch.current.scale * ratio)));
          }
        }}
        onTouchEnd={() => {
          pinch.current = null;
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          setScale((value) => (value > 1 ? 1 : 2));
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.url}
          alt=""
          draggable={false}
          className="max-h-[100dvh] max-w-[100vw] object-contain"
          style={{ transform: `scale(${scale})`, transformOrigin: "center center" }}
        />
      </div>

      {multiple ? (
        <>
          <button
            type="button"
            aria-label={uiCopy.lightbox.prev}
            className="absolute left-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-2xl text-white"
            onClick={(event) => {
              event.stopPropagation();
              go(index - 1);
            }}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label={uiCopy.lightbox.next}
            className="absolute right-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-2xl text-white"
            onClick={(event) => {
              event.stopPropagation();
              go(index + 1);
            }}
          >
            ›
          </button>
        </>
      ) : null}
    </div>
  );

  return createPortal(view, document.body);
}

function ZoomIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16.5 20 20.5M11 8.5v5M8.5 11h5" strokeLinecap="round" />
    </svg>
  );
}

function pinchDistance(
  a: { clientX: number; clientY: number } | null,
  b: { clientX: number; clientY: number } | null,
) {
  if (!a || !b) return 0;
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

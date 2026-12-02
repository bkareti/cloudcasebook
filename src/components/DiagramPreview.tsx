"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";

const MIN_SCALE = 0.2;
const MAX_SCALE = 6;
const clamp = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

interface View {
  scale: number;
  x: number;
  y: number;
}

/**
 * Full-screen preview for a rendered diagram: fit to screen, zoom (buttons, keys, Ctrl/⌘ + scroll, pinch on trackpads)
 * and pan (drag, scroll, arrow keys). Mounted only while open, so the SVG is never duplicated in the page otherwise.
 */
export function DiagramPreview({ svg, title, onClose }: { svg: string; title?: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const dragRef = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ dist: number; mx: number; my: number; view: View } | null>(null);
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  /** Gives the SVG its natural size, then scales it to fit the viewport and centres it. */
  const fit = useCallback(() => {
    const vp = viewportRef.current;
    const el = contentRef.current?.querySelector("svg");
    if (!vp || !el) return;
    const vb = el.viewBox?.baseVal;
    const rect = el.getBoundingClientRect();
    const w = vb && vb.width ? vb.width : rect.width;
    const h = vb && vb.height ? vb.height : rect.height;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.maxWidth = "none";
    sizeRef.current = { w, h };
    const pad = 40;
    const s = clamp(Math.min((vp.clientWidth - pad * 2) / w, (vp.clientHeight - pad * 2) / h, 2.5));
    setView({ scale: s, x: (vp.clientWidth - w * s) / 2, y: (vp.clientHeight - h * s) / 2 });
  }, []);

  const actualSize = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const { w, h } = sizeRef.current;
    setView({ scale: 1, x: (vp.clientWidth - w) / 2, y: Math.max(24, (vp.clientHeight - h) / 2) });
  }, []);

  /** Zooms by a factor around a point in viewport coordinates (defaults to the centre). */
  const zoomBy = useCallback((factor: number, cx?: number, cy?: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const px = cx ?? vp.clientWidth / 2;
    const py = cy ?? vp.clientHeight / 2;
    setView((v) => {
      const scale = clamp(v.scale * factor);
      const k = scale / v.scale;
      return { scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
    });
  }, []);

  // Open as a modal, lock page scroll, and fit once the dialog has its size.
  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const frame = requestAnimationFrame(fit);
    const onResize = () => fit();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      root.style.overflow = previous;
    };
  }, [fit]);

  // Wheel needs a non-passive listener so the page doesn't scroll: Ctrl/⌘ + wheel (and trackpad pinch) zooms, plain wheel pans.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const r = vp.getBoundingClientRect();
        zoomBy(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    vp.addEventListener("wheel", onWheel, { passive: false });
    return () => vp.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  const onKeyDown = (e: ReactKeyboardEvent) => {
    const step = 60;
    const keys: Record<string, () => void> = {
      "+": () => zoomBy(1.25),
      "=": () => zoomBy(1.25),
      "-": () => zoomBy(0.8),
      "0": fit,
      "1": actualSize,
      ArrowLeft: () => setView((v) => ({ ...v, x: v.x + step })),
      ArrowRight: () => setView((v) => ({ ...v, x: v.x - step })),
      ArrowUp: () => setView((v) => ({ ...v, y: v.y + step })),
      ArrowDown: () => setView((v) => ({ ...v, y: v.y - step })),
    };
    const action = keys[e.key];
    if (action) {
      e.preventDefault();
      action();
    }
  };

  /** Distance and midpoint of the first two active pointers, in viewport coordinates. */
  const pinchGeometry = () => {
    const vp = viewportRef.current;
    const [a, b] = [...pointersRef.current.values()];
    if (!vp || !a || !b) return null;
    const r = vp.getBoundingClientRect();
    return { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top };
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      // Two fingers: start a pinch and stop dragging.
      const g = pinchGeometry();
      pinchRef.current = g ? { ...g, view } : null;
      dragRef.current = null;
    } else if (pointersRef.current.size === 1) {
      dragRef.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y };
      setDragging(true);
    }
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pinch = pinchRef.current;
    if (pinch && pointersRef.current.size >= 2) {
      const g = pinchGeometry();
      if (!g) return;
      const scale = clamp(pinch.view.scale * (g.dist / pinch.dist));
      const k = scale / pinch.view.scale;
      // Keep the content under the starting midpoint under the fingers, and follow the fingers as they move.
      setView({ scale, x: g.mx - (pinch.mx - pinch.view.x) * k, y: g.my - (pinch.my - pinch.view.y) * k });
      return;
    }
    const d = dragRef.current;
    if (!d) return;
    setView((v) => ({ ...v, x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py }));
  };
  const endDrag = (e: ReactPointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      dragRef.current = null;
      setDragging(false);
    }
  };

  const btn =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-600";

  return (
    <dialog
      ref={dialogRef}
      aria-label={title ? `${title} preview` : "Diagram preview"}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
      onKeyDown={onKeyDown}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-3 backdrop:bg-slate-950/70 md:p-6"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5">
          <div className="mr-auto min-w-0">
            <div className="truncate text-sm font-semibold text-slate-900">{title ?? "Diagram"}</div>
            <div className="hidden text-[11px] text-slate-500 sm:block">Drag or scroll to move · Pinch or Ctrl/⌘ + scroll to zoom · 0 fits · Esc closes</div>
          </div>
          <button type="button" className={btn} onClick={() => zoomBy(0.8)} aria-label="Zoom out">
            <Icon d="M5 12h14" />
          </button>
          <button type="button" className={`${btn} w-16 tabular-nums`} onClick={actualSize} title="Actual size">
            {Math.round(view.scale * 100)}%
          </button>
          <button type="button" className={btn} onClick={() => zoomBy(1.25)} aria-label="Zoom in">
            <Icon d="M12 5v14M5 12h14" />
          </button>
          <button type="button" className={btn} onClick={fit}>
            <Icon d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            <span className="ml-1.5">Fit</span>
          </button>
          <button type="button" className={btn} onClick={() => dialogRef.current?.close()} aria-label="Close preview">
            <Icon d="M6 6l12 12M18 6 6 18" />
          </button>
        </div>
        <div
          ref={viewportRef}
          className={`relative flex-1 touch-none overflow-hidden bg-slate-50 ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
          style={{ backgroundImage: "radial-gradient(#e2e8f0 1px, transparent 1px)", backgroundSize: "20px 20px" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onDoubleClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            zoomBy(1.6, e.clientX - r.left, e.clientY - r.top);
          }}
        >
          <div
            ref={contentRef}
            className="absolute left-0 top-0 origin-top-left select-none"
            style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      </div>
    </dialog>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

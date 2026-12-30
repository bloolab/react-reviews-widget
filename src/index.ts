"use client";

import { createElement, useEffect, useRef } from "react";
import type { CSSProperties, ReactElement } from "react";

const API = "https://api.blootrue.com";

/** The four kinds of BlooTrue widget. Reviews is the default. */
export type BlooTrueWidgetType = "reviews" | "showcase" | "photo-quote" | "video-reviews";

export interface BlooTrueWidgetProps {
  /** The widget's ID, or the whole embed code, from your BlooTrue dashboard. */
  id: string;
  /** Only needed for a widget that is not a reviews widget and only when `id` is a bare ID. An embed code says it by itself. */
  type?: BlooTrueWidgetType;
  className?: string;
  style?: CSSProperties;
}

interface Target {
  type: BlooTrueWidgetType;
  id: string;
}

const ID = "([A-Za-z0-9_-]{6,40})";

/** Reads a bare ID, an embed code or a loader address. Anything else gives null, so nothing unknown reaches the page. */
export function parseWidget(input: string, type: BlooTrueWidgetType = "reviews"): Target | null {
  const raw = String(input ?? "").trim();
  const byClass = raw.match(new RegExp(`blootrue-(widget|showcase|photo-quote|video-reviews)-${ID}`));
  if (byClass) return { type: byClass[1] === "widget" ? "reviews" : (byClass[1] as BlooTrueWidgetType), id: byClass[2] };
  const byAddress = raw.match(new RegExp(`/api/(widgets|showcase|photo-quote|video-reviews)/embed/${ID}/`));
  if (byAddress) return { type: byAddress[1] === "widgets" ? "reviews" : (byAddress[1] as BlooTrueWidgetType), id: byAddress[2] };
  return new RegExp(`^${ID}$`).test(raw) ? { type, id: raw } : null;
}

/** The embed's own div, exactly as in the code BlooTrue gives for copying. */
const mountHtml = (t: Target): string => `<div class="blootrue-${t.type === "reviews" ? "widget" : t.type}-${t.id}"></div>`;

const loaderOf = (t: Target): string =>
  t.type === "reviews" ? `${API}/api/widgets/platform.js` : `${API}/api/${t.type}/embed/${encodeURIComponent(t.id)}/loader.js`;

/** The per-page marks the one-widget loaders leave, so that they draw a widget only once. */
const RAN: Record<string, string> = { showcase: "__btShowcase", "photo-quote": "__btPhotoQuote", "video-reviews": "__btVideoReviews" };

function load(t: Target): void {
  const src = loaderOf(t);
  const present = document.querySelector(`script[src="${src}"]`);
  if (t.type === "reviews") {
    // One script for every reviews widget on the site. It watches the page, so it
    // also finds a widget that arrives later, after a client-side navigation.
    if (!present) append(src);
    return;
  }
  // The other kinds have a script per widget that draws it once. After a client-side
  // navigation the old div is gone, so the mark is cleared and the script runs again.
  const marks = (window as unknown as Record<string, Record<string, unknown> | undefined>)[RAN[t.type]];
  const ranBefore = !!(marks && marks[t.id]);
  if (ranBefore) {
    delete marks![t.id];
    if (present) present.remove();
  }
  if (ranBefore || !present) append(src);
}

/** A developer's own machine is not a website. */
const LOCAL = /^(localhost|127\.[\d.]+|\[::1\])$|\.(localhost|local|test)$/;

/**
 * An empty script, once per widget and page: its address tells BlooTrue that the
 * widget was placed with this package. It says nothing about the visitor, and the
 * widget does not wait for it. Not asked for on a developer's own machine.
 */
function notePlaced(t: Target): void {
  if (LOCAL.test(window.location.hostname)) return;
  const src = "https://api.blootrue.com/api/widgets/placed.js?app=react&w=" + `blootrue-${t.type === "reviews" ? "widget" : t.type}-${t.id}`;
  if (!document.querySelector(`script[src="${src}"]`)) append(src);
}

function append(src: string): void {
  const s = document.createElement("script");
  s.src = src;
  s.async = true;
  document.body.appendChild(s);
}

/**
 * Shows a BlooTrue widget: your Google, Yelp, Facebook, Trustpilot and other
 * reviews, in the design you made in BlooTrue.
 *
 * ```tsx
 * <BlooTrueWidget id="AbCdEfGhIjKl" />
 * ```
 */
export function BlooTrueWidget({ id, type, className, style }: BlooTrueWidgetProps): ReactElement | null {
  const target = parseWidget(id, type);
  const key = target ? `${target.type}:${target.id}` : "";
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!target) {
      console.warn("[react-reviews-widget] `id` is not a BlooTrue widget ID or embed code. Copy it in BlooTrue: open your widget and click Embed.");
      return;
    }
    // Development runs effects twice, and a page can be restored with the widget already in it.
    notePlaced(target);
    const mount = box.current ? box.current.firstElementChild : null;
    if (target.type !== "reviews" && mount && mount.childElementCount > 0) return;
    load(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!target) return null;
  // React renders the embed's div once and leaves what is inside to BlooTrue's script:
  // no hydration mismatch, and a re-render never wipes the widget.
  return createElement("div", {
    key,
    ref: box,
    className,
    style,
    suppressHydrationWarning: true,
    dangerouslySetInnerHTML: { __html: mountHtml(target) },
  });
}

export default BlooTrueWidget;

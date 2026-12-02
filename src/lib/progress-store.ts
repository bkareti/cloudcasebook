"use client";

import { useSyncExternalStore } from "react";
import type { ProgressEntityValue } from "@/lib/enums";

/**
 * Study progress lives in the visitor's own browser (localStorage): no accounts, nothing stored on the server,
 * and each visitor sees only their own ratings. Components subscribe with useProgress().
 */
const STORAGE_KEY = "cloudcasebook.progress.v1";
const CHANGE_EVENT = "cloudcasebook:progress";

export interface ProgressEntry {
  /** Confidence 1–5. */
  c: number;
  /** Times rated. */
  n: number;
  /** Last rated (ISO date). */
  t: string;
}
export type ProgressStore = Readonly<Record<string, ProgressEntry>>;

export interface ProgressItem {
  type: ProgressEntityValue;
  id: string;
}

const EMPTY: ProgressStore = Object.freeze({});
let cachedRaw: string | null = null;
let cached: ProgressStore = EMPTY;

export const progressKey = (type: ProgressEntityValue, id: string) => `${type}:${id}`;

function readStore(): ProgressStore {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cached; // same reference while unchanged, as useSyncExternalStore requires
    cachedRaw = raw;
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    cached = parsed && typeof parsed === "object" ? (parsed as ProgressStore) : EMPTY;
  } catch {
    cached = EMPTY; // storage blocked or corrupt: behave as "nothing rated"
  }
  return cached;
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage); // other tabs
  window.addEventListener(CHANGE_EVENT, onChange); // this tab
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** The visitor's ratings. Empty on the server and on first paint, then the stored values. */
export function useProgress(): ProgressStore {
  return useSyncExternalStore(subscribe, readStore, () => EMPTY);
}

export const confidenceOf = (store: ProgressStore, type: ProgressEntityValue, id: string): number | null =>
  store[progressKey(type, id)]?.c ?? null;

/** Saves a 1–5 rating. Returns false if the browser refuses storage (for example some private modes). */
export function saveConfidence(type: ProgressEntityValue, id: string, confidence: number): boolean {
  try {
    const current = readStore();
    const k = progressKey(type, id);
    const next: Record<string, ProgressEntry> = { ...current, [k]: { c: confidence, n: (current[k]?.n ?? 0) + 1, t: new Date().toISOString() } };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch {
    return false;
  }
}

/** Removes every rating on this device. */
export function clearProgress(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* nothing to clear */
  }
}

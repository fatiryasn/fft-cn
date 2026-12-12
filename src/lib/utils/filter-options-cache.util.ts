"use client";

import {
  getAllCategoriesForFilter,
  getAllAccountsForFilter,
} from "@/services/transaction.service";

type Entry<T> = { data: T; ts: number };
const TTL = 10 * 60_000;

let catsCache: Entry<any> | null = null;
let accsCache: Entry<any> | null = null;
let catsInflight: Promise<any> | null = null;
let accsInflight: Promise<any> | null = null;

async function cached<T>(
  getCache: () => Entry<T> | null,
  setCache: (e: Entry<T> | null) => void,
  getInflight: () => Promise<any> | null,
  setInflight: (p: Promise<any> | null) => void,
  fetcher: () => Promise<T>,
): Promise<T> {
  const c = getCache();
  if (c && Date.now() - c.ts < TTL) return c.data;

  const inflight = getInflight();
  if (inflight) return inflight;

  const p = (async () => {
    const result = await fetcher();
    if (!(result as any).error) setCache({ data: result, ts: Date.now() });
    return result;
  })();

  setInflight(p);
  try {
    return await p;
  } finally {
    setInflight(null);
  }
}

export function getFilterCategories() {
  return cached(
    () => catsCache,
    (e) => (catsCache = e),
    () => catsInflight,
    (p) => (catsInflight = p),
    getAllCategoriesForFilter,
  );
}

export function getFilterAccounts() {
  return cached(
    () => accsCache,
    (e) => (accsCache = e),
    () => accsInflight,
    (p) => (accsInflight = p),
    getAllAccountsForFilter,
  );
}

export function invalidateFilterCaches() {
  catsCache = null;
  accsCache = null;
}

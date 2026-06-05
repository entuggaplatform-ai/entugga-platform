import { useState, useEffect, useRef } from 'react';

const CACHE_NAME = 'firebase-images-v2';
// 7-day TTL for cached images (in milliseconds)
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Custom hook for loading and caching Firebase Storage images (or any remote image URL).
 *
 * Strategy (in order):
 *  1. Local/data URLs → use directly, no caching needed.
 *  2. Cache API hit (within TTL) → serve blob as object URL instantly.
 *  3. Cache API hit but expired, OR cache miss → fetch from network,
 *     store in Cache API with a timestamp header, serve as object URL.
 *  4. Network failure → fall back to raw src string (works on localhost/dev).
 *
 * The returned object URL is revoked on unmount to prevent memory leaks.
 */
export function useFirebaseImageCache(src: string): {
  resolvedSrc: string | null;
  isLoading: boolean;
  hasError: boolean;
} {
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    // Reset state when src changes
    setIsLoading(true);
    setHasError(false);
    setResolvedSrc(null);

    // Cleanup previous object URL
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    if (!src) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    // ── Strategy 1: Local or data URLs — use directly ──────────────────────────
    if (src.startsWith('/') || src.startsWith('data:') || src.startsWith('blob:')) {
      setResolvedSrc(src);
      setIsLoading(false);
      return;
    }

    async function loadImage() {
      try {
        // ── Strategy 2: Check Cache API ──────────────────────────────────────────
        if (typeof caches !== 'undefined') {
          const cache = await caches.open(CACHE_NAME);
          const cachedResponse = await cache.match(src);

          if (cachedResponse) {
            // Check TTL via the custom header we stored at cache time
            const cachedAt = cachedResponse.headers.get('x-cached-at');
            const age = cachedAt ? Date.now() - parseInt(cachedAt, 10) : Infinity;

            if (age < CACHE_TTL_MS) {
              // ── Cache HIT (fresh) ───────────────────────────────────────────
              const blob = await cachedResponse.blob();
              if (!cancelled && blob.size > 0) {
                const objectUrl = URL.createObjectURL(blob);
                objectUrlRef.current = objectUrl;
                setResolvedSrc(objectUrl);
                setIsLoading(false);
                return;
              }
            }
            // Cache exists but is stale — delete it and re-fetch below
            await cache.delete(src);
          }
        }

        // ── Strategy 3: Fetch from network & store in cache ─────────────────────
        const response = await fetch(src, {
          mode: 'cors',
          credentials: 'omit',
        });

        if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);

        // Build a new response with a custom timestamp header for TTL tracking
        const blob = await response.blob();
        if (blob.size === 0) throw new Error('Empty blob received');

        if (!cancelled) {
          // Store in Cache API with timestamp
          if (typeof caches !== 'undefined') {
            try {
              const cache = await caches.open(CACHE_NAME);
              const headersToCache = new Headers(response.headers);
              headersToCache.set('x-cached-at', String(Date.now()));
              headersToCache.set('Access-Control-Allow-Origin', '*');
              const responseToCache = new Response(blob.slice(0), {
                status: 200,
                statusText: 'OK',
                headers: headersToCache,
              });
              await cache.put(src, responseToCache);
            } catch (cacheErr) {
              // Cache store failure is non-fatal — we still serve the image
              console.warn('[useFirebaseImageCache] Cache store failed:', cacheErr);
            }
          }

          const objectUrl = URL.createObjectURL(blob);
          objectUrlRef.current = objectUrl;
          setResolvedSrc(objectUrl);
          setIsLoading(false);
        }
      } catch (err) {
        // ── Strategy 4: Network failure — fall back to raw URL ─────────────────
        console.warn('[useFirebaseImageCache] Load failed, using raw fallback:', src, err);
        if (!cancelled) {
          setResolvedSrc(src); // raw URL fallback (works in dev/browser context)
          setHasError(true);
          setIsLoading(false);
        }
      }
    }

    loadImage();

    return () => {
      cancelled = true;
      // Note: we keep the objectUrl alive until component fully unmounts
      // (the ref cleanup happens at the top of the next effect run or on unmount below)
    };
  }, [src]);

  // Final cleanup on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  return { resolvedSrc, isLoading, hasError };
}

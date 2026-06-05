import React from 'react';
import { useFirebaseImageCache } from '@/hooks/useFirebaseImageCache';

interface CachedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  /** Optional callback invoked when the image fails to load from both cache and network */
  onLoadError?: (src: string) => void;
}

/**
 * CachedImage — Drop-in replacement for <img> that:
 *  - Caches Firebase Storage images in the Browser Cache API with a 7-day TTL
 *  - Serves cached images as blob object URLs (bypassing CORS on reload)
 *  - Shows a shimmer skeleton placeholder while loading
 *  - Falls back to raw src on cache/network failure (works in dev mode)
 *  - Prevents memory leaks by revoking object URLs on unmount
 *
 * API is fully compatible with standard <img> HTML attributes.
 */
export default function CachedImage({
  src,
  alt,
  className,
  style,
  onLoadError,
  ...props
}: CachedImageProps) {
  const { resolvedSrc, isLoading, hasError } = useFirebaseImageCache(src);
  const [imgError, setImgError] = React.useState(false);

  // Notify parent if there was a load error
  React.useEffect(() => {
    if (hasError && onLoadError) {
      onLoadError(src);
    }
  }, [hasError, src, onLoadError]);

  // ── Loading state: shimmer skeleton ──────────────────────────────────────────
  if (isLoading || !resolvedSrc) {
    return (
      <div
        className={className}
        style={{
          ...style,
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#e5e7eb',
        }}
        aria-label={`Loading ${alt}`}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)',
            backgroundSize: '200% 100%',
            animation: 'cached-image-shimmer 1.5s infinite linear',
          }}
        />
        <style>{`
          @keyframes cached-image-shimmer {
            0%   { background-position: -200% 0; }
            100% { background-position:  200% 0; }
          }
        `}</style>
      </div>
    );
  }

  // ── Loaded state: render img ─────────────────────────────────────────────────
  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      style={style}
      crossOrigin={!imgError && resolvedSrc?.startsWith('http') ? 'anonymous' : undefined}
      onError={(e) => {
        // If it failed with crossOrigin, try again without it (native fallback)
        if (!imgError && resolvedSrc?.startsWith('http')) {
            setImgError(true);
            return;
        }

        // If even the resolved/fallback URL fails in the img tag itself,
        // notify parent — the src prop is the original URL for reference
        if (onLoadError) onLoadError(src);
      }}
      {...props}
    />
  );
}

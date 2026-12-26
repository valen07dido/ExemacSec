'use client';

import React, { useCallback, useState } from 'react';

export function getLocalProductImageUrl(code) {
  return `/api/product-images/${encodeURIComponent(code)}`;
}

function ImageWithFallback({ sources, alt, className, loading, fallback }) {
  const [index, setIndex] = useState(0);
  const advance = useCallback(() => {
    setIndex((current) => current === index ? index + 1 : current);
  }, [index]);
  const checkImage = useCallback((image) => {
    // A broken image may have finished loading before hydration.
    if (image?.complete && image.naturalWidth === 0) advance();
  }, [advance]);
  const src = sources[index];

  if (!src) return fallback;

  return (
    // The sources include local uploads and URLs supplied by the external catalog.
    // eslint-disable-next-line @next/next/no-img-element
    <img key={src} ref={checkImage} src={src} alt={alt} className={className} loading={loading} onError={advance} />
  );
}

export default function ProductImage({ code, remoteUrl, alt, className, loading = 'lazy', fallback = null }) {
  const hasCode = code != null && code !== '';
  const catalogUrl = typeof remoteUrl === 'string' && /^https?:\/\//i.test(remoteUrl.trim()) ? remoteUrl.trim() : null;
  const sources = [...new Set([
    hasCode && getLocalProductImageUrl(code),
    catalogUrl,
    hasCode && `https://exemac.com.ar/Imagenes.Genesis.Seg/${encodeURIComponent(code)}.jpg`,
  ].filter(Boolean))];

  return (
    <ImageWithFallback
      key={JSON.stringify(sources)}
      sources={sources}
      alt={alt}
      className={className}
      loading={loading}
      fallback={fallback}
    />
  );
}

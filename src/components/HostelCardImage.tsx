"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

interface HostelCardImageProps {
  alt: string;
  className: string;
  fetchPriority?: ImageProps["fetchPriority"];
  loading?: ImageProps["loading"];
  sizes: string;
  src: string | null | undefined;
}

export function HostelCardImage({
  alt,
  className,
  fetchPriority,
  loading,
  sizes,
  src,
}: HostelCardImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    // With an empty alt the photo is decorative (the card text already names the
    // hostel), so the placeholder is hidden from assistive tech as well.
    const isDecorative = alt === "";

    return (
      <div
        aria-hidden={isDecorative ? "true" : undefined}
        aria-label={isDecorative ? undefined : `No photo available for ${alt}`}
        className="hostel-image-fallback grid h-full w-full place-items-center bg-surface-muted px-3 text-center text-meta font-medium text-muted"
        role={isDecorative ? undefined : "img"}
      >
        Photo unavailable
      </div>
    );
  }

  return (
    <Image
      alt={alt}
      className={className}
      fetchPriority={fetchPriority}
      fill
      loading={loading}
      onError={() => setFailedSrc(src)}
      sizes={sizes}
      src={src}
    />
  );
}

"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

interface AvatarImageProps {
  alt: string;
  className: string;
  /** Shown when there is no image, or the image fails to load (usually the person's initials). */
  fallback: ReactNode;
  height: number;
  src: string | null | undefined;
  width: number;
}

/**
 * A profile photo that falls back to the caller's own placeholder when the image cannot be shown.
 * A missing URL was already handled everywhere; a URL that fails (deleted file, expired link,
 * network error) used to leave a broken-image icon. The fallback markup stays with each caller, so
 * every avatar keeps its own size and colours.
 */
export function AvatarImage({ alt, className, fallback, height, src, width }: AvatarImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // A server-rendered image can fail before React attaches onError, so that event is never seen.
  // Checking the element once it mounts catches an image that has already failed.
  useEffect(() => {
    const image = imageRef.current;
    if (src && image?.complete && image.naturalWidth === 0) setFailedSrc(src);
  }, [src]);

  if (!src || failedSrc === src) return <>{fallback}</>;

  return (
    <Image
      alt={alt}
      className={className}
      height={height}
      onError={() => setFailedSrc(src)}
      ref={imageRef}
      src={src}
      unoptimized
      width={width}
    />
  );
}

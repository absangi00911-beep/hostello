"use client";

import Image, { type ImageProps } from "next/image";
import { useState, type ReactNode } from "react";

type FallbackImageProps = Omit<ImageProps, "onError" | "src"> & {
  /** Shown when there is no image, or the image fails to load. Usually the caller's own empty state. */
  fallback: ReactNode;
  src: string | null | undefined;
};

/**
 * A hostel photo that looks like a missing photo when its file cannot be shown.
 * A hostel without a photo already had a placeholder at every call site; a URL that fails
 * (deleted file, expired link, network error) used to leave a broken-image icon instead.
 * Every other `next/image` prop (fill, sizes, priority, className, ...) passes straight through.
 */
export function FallbackImage({ alt, fallback, src, ...imageProps }: FallbackImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) return <>{fallback}</>;

  return <Image {...imageProps} alt={alt} onError={() => setFailedSrc(src)} src={src} />;
}

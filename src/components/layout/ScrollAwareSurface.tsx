"use client";

import { useEffect, useState, type ReactNode } from "react";

export function ScrollAwareSurface({
  as,
  ariaLabel,
  children,
  className,
  scrolledClassName,
  bottomBar = false,
}: {
  as: "header" | "nav";
  ariaLabel?: string;
  children: ReactNode;
  className: string;
  scrolledClassName: string;
  /** Marks a fixed bar at the bottom of the screen so the footer can clear it. */
  bottomBar?: boolean;
}) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    function updateScrollState() {
      setIsScrolled(window.scrollY > 0);
    }

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateScrollState);
    };
  }, []);

  const Element = as;
  const classes = [
    className,
    "transition-shadow duration-200 motion-reduce:transition-none",
    isScrolled ? scrolledClassName : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Element
      aria-label={ariaLabel}
      className={classes}
      data-mobile-bottom-bar={bottomBar ? "" : undefined}
      data-scrolled={isScrolled ? "true" : "false"}
    >
      {children}
    </Element>
  );
}

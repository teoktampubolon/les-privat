"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { smoothScrollToId } from "@/lib/smooth-scroll";

interface SmoothAnchorLinkProps {
  href: string;
  offset?: number;
  duration?: number;
  className?: string;
  children: React.ReactNode;
}

function extractHashId(href: string): string | null {
  const hashIdx = href.indexOf("#");
  if (hashIdx === -1) return null;
  const id = href.slice(hashIdx + 1).trim();
  return id || null;
}

export function SmoothAnchorLink({
  href,
  offset = 80,
  duration = 850,
  className = "",
  children,
}: SmoothAnchorLinkProps) {
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    const targetId = extractHashId(href);
    if (!targetId) return;

    const targetPath = href.startsWith("#")
      ? window.location.pathname
      : href.split("#")[0] || "/";

    const isSamePage = window.location.pathname === targetPath;
    if (isSamePage && document.getElementById(targetId)) {
      e.preventDefault();
      smoothScrollToId(targetId, { offset, duration });
      window.history.replaceState(null, "", `#${targetId}`);
    }
  }

  return (
    <Link href={href} onClick={handleClick} className={className}>
      {children}
    </Link>
  );
}

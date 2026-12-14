"use client";

import type { MouseEvent } from "react";
import { useRouter } from "next/navigation";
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
  duration = 900,
  className = "",
  children,
}: SmoothAnchorLinkProps) {
  const router = useRouter();

  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    const targetId = extractHashId(href);
    if (!targetId) return;

    e.preventDefault();
    e.stopPropagation();

    if (document.getElementById(targetId)) {
      smoothScrollToId(targetId, { offset, duration });
      window.history.replaceState(null, "", `#${targetId}`);
      return;
    }

    const targetPath = href.startsWith("#") ? "/" : href.split("#")[0] || "/";
    router.push(`${targetPath}#${targetId}`);
  }

  return (
    <a href={href} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}

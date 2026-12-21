"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

interface AvatarImageProps {
  src?: string;
  alt: string;
  sizeClass?: string;
  roundedClass?: string;
}

function getInitials(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export function AvatarImage({
  src,
  alt,
  sizeClass = "h-20 w-20",
  roundedClass = "rounded-full",
}: AvatarImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        className={`${sizeClass} ${roundedClass} shrink-0 flex items-center justify-center bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold select-none`}
      >
        {getInitials(alt)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} ${roundedClass} shrink-0 object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800`}
    />
  );
}
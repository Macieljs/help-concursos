"use client";

import React from "react";

export function BrandLogo({
  className = "w-8 h-8",
  variant = "onDark",
}: {
  className?: string;
  variant?: "onLight" | "onDark";
}) {
  const stroke = variant === "onDark" ? "#FFFFFF" : "#0E4234";
  const accent = "#2FD396";

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Help Concursos (HC)"
      role="img"
    >
      {/* Outer C arc */}
      <path
        d="M 79.5 25.3 A 38.5 38.5 0 1 0 79.5 74.7"
        stroke={stroke}
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* Inner H */}
      <rect x="34" y="30" width="9" height="40" rx="4.5" fill={stroke} />
      <rect x="60" y="30" width="9" height="40" rx="4.5" fill={stroke} />
      <rect x="38" y="45.5" width="27" height="9" fill={stroke} />
      {/* Emerald mint accent inside crossbar */}
      <rect x="41.5" y="47.8" width="13" height="4.4" rx="2.2" fill={accent} />
      <circle cx="58.8" cy="50" r="2.2" fill={accent} />
    </svg>
  );
}

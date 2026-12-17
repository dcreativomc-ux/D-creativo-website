import React from "react";

export default function GoodLogo({ className = "h-6 md:h-7 w-auto" }: { className?: string }) {
  return (
    <img
      src="/logoo.png"
      alt="D-CREATIVO"
      className={`object-contain block ${className}`}
    />
  );
}

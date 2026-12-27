"use client";

import React from "react";

interface LightFlowCanvasProps {
  children: React.ReactNode;
}

/**
 * Clean light editorial wrapper for Services + Portfolio on the Home page.
 * Zero transform/pulling so scrolling inside Services & Portfolio is 100% natural,
 * and fixed modals inside stay properly anchored to the viewport.
 */
export default function LightFlowCanvas({ children }: LightFlowCanvasProps) {
  return (
    <div
      data-light-section
      className="relative z-20 bg-[#f4f3ef] overflow-x-clip shadow-[0_38px_48px_-18px_rgba(0,0,0,0.48)]"
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}

"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

interface ColorPaletteContextType {
  colorMode: 0 | 1;
  togglePalette: () => void;
}

const ColorPaletteContext = createContext<ColorPaletteContextType>({
  colorMode: 0,
  togglePalette: () => {},
});

export const useColorPalette = () => useContext(ColorPaletteContext);

export function ColorPaletteProvider({ children }: { children: React.ReactNode }) {
  const [colorMode, setColorMode] = useState<0 | 1>(0);
  const togglePalette = useCallback(() => {
    setColorMode((mode) => (mode === 0 ? 1 : 0));
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select, [contenteditable='true']")) return;
      if (event.key?.toLowerCase() === "d") togglePalette();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePalette]);

  return (
    <ColorPaletteContext.Provider value={{ colorMode, togglePalette }}>
      {children}
    </ColorPaletteContext.Provider>
  );
}

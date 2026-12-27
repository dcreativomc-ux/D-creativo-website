"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";

interface PreloaderContextType {
  isLoading: boolean;
  isTransitioning: boolean;
  replayPreloader: () => void;
  finishPreloader: () => void;
  triggerPageTransition: (callback?: () => void) => void;
}

const PreloaderContext = createContext<PreloaderContextType>({
  isLoading: true,
  isTransitioning: false,
  replayPreloader: () => {},
  finishPreloader: () => {},
  triggerPageTransition: () => {},
});

export const usePreloader = () => useContext(PreloaderContext);

export function PreloaderProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const replayPreloader = useCallback(() => {
    // Disabled blocking preloader in favor of vertical-line page transition
  }, []);

  const finishPreloader = useCallback(() => {
    setIsLoading(false);
  }, []);

  const triggerPageTransition = useCallback((callback?: () => void) => {
    if (navTimerRef.current) clearTimeout(navTimerRef.current);
    if (endTimerRef.current) clearTimeout(endTimerRef.current);

    setIsTransitioning(true);
    // Navigate early behind the closing curtain so the new page renders while teeth close
    navTimerRef.current = setTimeout(() => {
      if (callback) callback();
      endTimerRef.current = setTimeout(() => {
        setIsTransitioning(false);
      }, 420);
    }, 320);
  }, []);

  useEffect(() => {
    return () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
      if (endTimerRef.current) clearTimeout(endTimerRef.current);
    };
  }, []);

  useEffect(() => {
    // If loading, lock scroll
    if (isLoading) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  }, [isLoading]);

  return (
    <PreloaderContext.Provider
      value={{
        isLoading,
        isTransitioning,
        replayPreloader,
        finishPreloader,
        triggerPageTransition,
      }}
    >
      {children}
    </PreloaderContext.Provider>
  );
}

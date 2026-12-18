"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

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

  const replayPreloader = useCallback(() => {
    // Disabled blocking preloader in favor of vertical-line page transition
  }, []);

  const finishPreloader = useCallback(() => {
    setIsLoading(false);
  }, []);

  const triggerPageTransition = useCallback((callback?: () => void) => {
    setIsTransitioning(true);
    setTimeout(() => {
      if (callback) callback();
      setTimeout(() => {
        setIsTransitioning(false);
      }, 600);
    }, 680);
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

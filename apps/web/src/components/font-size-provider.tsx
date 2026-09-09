"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type FontSize = "normal" | "medium" | "large";

export const FONT_SIZE_STORAGE_KEY = "kidngai.font-size.v1";

type FontSizeContextValue = {
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
};

const FontSizeContext = createContext<FontSizeContextValue>({
  fontSize: "normal",
  setFontSize: () => {},
});

export function FontSizeProvider({ children }: { children: ReactNode }) {
  const [fontSize, setFontSizeState] = useState<FontSize>("normal");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FONT_SIZE_STORAGE_KEY);
      if (saved === "normal" || saved === "medium" || saved === "large") {
        setFontSizeState(saved);
        document.documentElement.setAttribute("data-font-size", saved);
      } else {
        document.documentElement.setAttribute("data-font-size", "normal");
      }
    } catch {
      document.documentElement.setAttribute("data-font-size", "normal");
    }
  }, []);

  const setFontSize = useCallback((size: FontSize) => {
    setFontSizeState(size);
    try {
      window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, size);
    } catch {
      // ignore storage unavailability
    }
    document.documentElement.setAttribute("data-font-size", size);
  }, []);

  return (
    <FontSizeContext.Provider value={{ fontSize, setFontSize }}>
      {children}
    </FontSizeContext.Provider>
  );
}

export function useFontSize() {
  return useContext(FontSizeContext);
}

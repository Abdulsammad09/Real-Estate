"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type DarTheme = "light" | "dark";

const DarSiteContext = createContext(false);
const DarThemeContext = createContext<{ theme: DarTheme; toggleTheme: () => void }>({
  theme: "light",
  toggleTheme: () => undefined,
});

export function useDarSite(): boolean {
  return useContext(DarSiteContext);
}

export function useDarTheme() {
  return useContext(DarThemeContext);
}

export function DarSiteProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<DarTheme>("light");

  useEffect(() => {
    const stored = window.localStorage.getItem("dar-theme");
    if (stored === "dark" || stored === "light") {
      setTheme(stored);
    }
  }, []);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () => {
        setTheme((current) => {
          const next = current === "dark" ? "light" : "dark";
          window.localStorage.setItem("dar-theme", next);
          return next;
        });
      },
    }),
    [theme],
  );

  return (
    <DarSiteContext.Provider value={true}>
      <DarThemeContext.Provider value={value}>
        <div className={`dar-site flex min-h-full flex-1 flex-col ${theme === "dark" ? "dark" : ""}`}>{children}</div>
      </DarThemeContext.Provider>
    </DarSiteContext.Provider>
  );
}

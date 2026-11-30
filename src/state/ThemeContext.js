import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "@pennywise/theme-mode";

const Ctx = createContext({ mode: "light", setMode: () => {}, resetTheme: () => {} });

export const useThemeMode = () => useContext(Ctx);

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState("light");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored && (stored === "dark" || stored === "light") && !cancelled) {
          setModeState(stored);
        }
      } catch (_) {}
      if (!cancelled) setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback(async (value) => {
    try {
      if (value === "light") {
        await AsyncStorage.removeItem(STORAGE_KEY);
      } else {
        await AsyncStorage.setItem(STORAGE_KEY, value);
      }
    } catch (_) {}
  }, []);

  const setMode = useCallback(
    (value) => {
      const normalized = value === "dark" ? "dark" : "light";
      setModeState(normalized);
      persist(normalized);
    },
    [persist]
  );

  const resetTheme = useCallback(() => {
    setModeState("light");
    persist("light");
  }, [persist]);

  const value = useMemo(
    () => ({ mode, setMode, resetTheme, hydrated }),
    [mode, setMode, resetTheme, hydrated]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

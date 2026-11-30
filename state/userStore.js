import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

let Async;
try {
  Async = require("@react-native-async-storage/async-storage").default;
} catch (error) {
  Async = {
    getItem: async () => null,
    setItem: async () => {},
    removeItem: async () => {},
  };
  if (__DEV__) {
    console.warn("[userStore] AsyncStorage not available, using in-memory fallback.");
  }
}

const PROFILE_KEY = "@pennywise/profile.v1";

export const DEFAULT_PROFILE = {
  id: "local",
  name: "Guest",
  email: "",
  twoFAEnabled: false,
  allowWithoutPassword: false,
  theme: "light",
  notifications: false,
  developerToolsEnabled: false,
  updatedAt: 0,
  version: 1,
};

const UserContext = createContext(null);

function normalizeProfile(raw) {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PROFILE };
  }

  const normalized = {
    ...DEFAULT_PROFILE,
    ...raw,
  };

  normalized.id = normalized.id || DEFAULT_PROFILE.id;
  normalized.twoFAEnabled = !!normalized.twoFAEnabled;
  normalized.allowWithoutPassword = !!normalized.allowWithoutPassword;
  normalized.notifications = !!normalized.notifications;
  normalized.developerToolsEnabled = !!normalized.developerToolsEnabled;
  normalized.theme = normalized.theme === "dark" ? "dark" : "light";
  normalized.version = DEFAULT_PROFILE.version;
  normalized.updatedAt = typeof normalized.updatedAt === "number" ? normalized.updatedAt : Date.now();

  return normalized;
}

export function UserProvider({ children }) {
  const [profile, setProfile] = useState(() => ({ ...DEFAULT_PROFILE }));

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const stored = await Async.getItem(PROFILE_KEY);
        if (!stored) {
          if (!cancelled) {
            setProfile({ ...DEFAULT_PROFILE });
          }
          return;
        }

        const parsed = JSON.parse(stored);
        const normalized = normalizeProfile(parsed);
        if (!cancelled) {
          setProfile(normalized);
        }
      } catch (error) {
        if (__DEV__) {
          console.warn("[userStore] Failed to load profile", error);
        }
        if (!cancelled) {
          setProfile({ ...DEFAULT_PROFILE });
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const updateProfile = useCallback(async (partial) => {
    if (!partial || typeof partial !== "object") {
      return null;
    }

    let nextProfile = null;
    setProfile((prev) => {
      nextProfile = normalizeProfile({ ...prev, ...partial, updatedAt: Date.now() });
      return nextProfile;
    });

    if (!nextProfile) {
      return null;
    }

    try {
      await Async.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
    } catch (error) {
      if (__DEV__) {
        console.warn("[userStore] Failed to persist profile", error);
      }
    }

    return nextProfile;
  }, []);

  const resetProfile = useCallback(async () => {
    const reset = { ...DEFAULT_PROFILE };
    setProfile(reset);
    try {
      await Async.removeItem(PROFILE_KEY);
    } catch (error) {
      if (__DEV__) {
        console.warn("[userStore] Failed to reset profile", error);
      }
    }
    return reset;
  }, []);

  const value = useMemo(
    () => ({ profile, updateProfile, resetProfile }),
    [profile, updateProfile, resetProfile]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}

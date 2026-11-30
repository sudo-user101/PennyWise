
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../firebase_config";

const AuthCtx = createContext({ user: null, role: "guest", isAdmin: false, loading: true, refresh: async () => {} });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("guest");
  const [loading, setLoading] = useState(true);
  const [guestSession, setGuestSession] = useState(false);

  const computeRole = async (u) => {
    if (!u) return "guest";
    const uid = u.uid;
    const email = (u.email || "").trim().toLowerCase();
    const isGuest = !!u.isAnonymous;

    try {
      const ref = doc(db, "users", uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() || {};
        return (data.role && String(data.role).trim()) || (isGuest ? "guest" : "user");
      }
      const defaultRole = isGuest ? "guest" : "user";
      await setDoc(ref, { userId: uid, email, role: defaultRole, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
      return defaultRole;
    } catch (error) {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.log("[AuthContext] computeRole failed:", error?.code || error?.message || error);
      }
      return isGuest ? "guest" : "user";
    }
  };

  const refresh = async () => {
    setLoading(true);
    const current = auth?.currentUser || null;
    try {
      const r = await computeRole(current);
      setUser(current);
      setRole(r);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      setLoading(true);
      if (!u) {
        setUser(null); setRole("guest"); setLoading(false); return;
      }
      setGuestSession(false);
      let resolvedRole = "guest";
      try {
        const r = await computeRole(u);
        resolvedRole = r;
        setUser(u);
        setRole(r);
      } finally {
        setLoading(false);
      }
      if (__DEV__) console.log("[diag/profile] role:", resolvedRole, "user:", { uid: u.uid, email: u.email });
    });
    return () => unsub();
  }, []);

  const value = useMemo(() => ({
    user,
    role,
    isAdmin: role === "admin",
    loading,
    refresh,
    guestSession,
    setGuestSession,
  }), [user, role, loading, guestSession]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);

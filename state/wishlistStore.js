import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { addToWishlist, removeFromWishlist, getWishlist, isWishlisted } from "../src/services/wishlist";
import { useAuth } from "../src/state/AuthContext";

const WishlistContext = createContext(null);

const TEST_WISHLIST_ID = "test-wishlist-airpods-max";
const TEST_ITEM = {
  id: TEST_WISHLIST_ID,
  name: "Apple AirPods Max",
  price: 119999,
  retailer: "Takealot",
  link: "https://www.takealot.com/apple-airpods-max/PLID95957270",
  addedAt: Date.now(),
};

const EXTRA_PRODUCTS = [
  {
    id: "test-wishlist-macbook-air-m2",
    name: "Apple MacBook Air 13\" M2 8C CPU 8C GPU 16GB RAM 256GB SSD",
    price: 16499,
    retailer: "Takealot",
    link: "https://www.takealot.com/apple-macbook-air-13-m2/PLID73612748",
  },
  {
    id: "test-wishlist-ipad-pro-m4",
    name: "Apple iPad Pro 13\" M4 512GB WiFi",
    price: 34999,
    retailer: "Takealot",
    link: "https://www.takealot.com/apple-ipad-pro-13-m4/PLID73994820",
  },
];

export function WishlistProvider({ children }) {
  const [items, setItems] = useState([]);
  const { user, loading } = useAuth();
  const currentUid = user?.uid ?? null;

  const readRemote = useCallback(async (uid) => {
    if (!uid) return [];
    try {
      const rows = await getWishlist(uid);
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.log("[wishlist] fetched", rows.length, "items for", uid);
      }
      return rows;
    } catch (error) {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.log("[wishlist][error] fetch:", error?.message || error);
      }
      throw error;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (loading) {
      return () => {
        cancelled = true;
      };
    }

    if (!currentUid) {
      setItems([]);
      return () => {
        cancelled = true;
      };
    }

    (async () => {
      try {
        const rows = await readRemote(currentUid);
        if (!cancelled) {
          setItems(rows);
        }
      } catch (error) {
        if (!cancelled) {
          setItems([]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentUid, loading, readRemote]);

  const addItem = useCallback((item) => {
    setItems((prev) => {
      const existing = prev.find((existing) => existing.id === item.id);
      const payload = {
        ...item,
        addedAt: item.addedAt ?? Date.now(),
      };
      if (existing) {
        const merged = { ...existing, ...payload, addedAt: existing.addedAt ?? payload.addedAt };
        if (JSON.stringify(existing) === JSON.stringify(merged)) {
          return prev;
        }
        return prev.map((i) => (i.id === item.id ? merged : i));
      }
      return [...prev, payload];
    });
  }, []);

  const removeItem = useCallback(
    (entry) => {
      if (!entry) return;
      const docId = typeof entry === "string" ? entry : entry?.id ?? entry?.productId;
      const productId = typeof entry === "string" ? entry : entry?.productId ?? entry?.id;
      if (!docId && !productId) return;
      setItems((prev) => prev.filter((item) => item.id !== docId && item.productId !== productId));
      if (currentUid && productId) {
        removeFromWishlist(currentUid, productId).catch((error) => {
          if (__DEV__) {
            // eslint-disable-next-line no-console
            console.log("[wishlist][error] remove:", error?.message || error);
          }
        });
      }
    },
    [currentUid]
  );

  const clear = useCallback(() => {
    setItems((prev) => {
      if (currentUid) {
        prev.forEach((item) => {
          const productId = item.productId || item.id;
          if (!productId) return;
          removeFromWishlist(currentUid, productId).catch((error) => {
            if (__DEV__) {
              // eslint-disable-next-line no-console
              console.log("[wishlist][error] clear:", error?.message || error);
            }
          });
        });
      }
      return [];
    });
  }, [currentUid]);

  const sortByPriceAsc = useCallback(() => {
    setItems((prev) => [...prev].sort((a, b) => (a.price ?? 0) - (b.price ?? 0)));
  }, []);

  const sortByPriceDesc = useCallback(() => {
    setItems((prev) => [...prev].sort((a, b) => (b.price ?? 0) - (a.price ?? 0)));
  }, []);

  const resetOrder = useCallback(() => {
    setItems((prev) => [...prev].sort((a, b) => (a.addedAt ?? 0) - (b.addedAt ?? 0)));
  }, []);

  const contains = useCallback((id) => items.some((item) => item.id === id), [items]);

  const addRandomExtras = useCallback(() => {
    let added = null;
    setItems((prev) => {
      const available = EXTRA_PRODUCTS.filter((product) => !prev.some((item) => item.id === product.id));
      if (available.length === 0) {
        return prev;
      }
      const choice = available[Math.floor(Math.random() * available.length)];
      const entry = {
        ...choice,
        price: choice.price + Math.floor(Math.random() * 500),
        addedAt: Date.now(),
      };
      added = entry;
      return [...prev, entry];
    });
    return added;
  }, []);

  const clearExtras = useCallback(() => {
    setItems((prev) => prev.filter((item) => item.id === TEST_WISHLIST_ID));
  }, []);

  const load = useCallback(
    async (uid = currentUid) => {
      if (!uid) {
        setItems([]);
        return [];
      }
      try {
        const rows = await readRemote(uid);
        setItems(rows);
        return rows;
      } catch (error) {
        setItems([]);
        throw error;
      }
    },
    [currentUid, readRemote]
  );

  const addRemote = useCallback(
    async (arg1, arg2) => {
      const uid = typeof arg1 === "string" || arg1 == null ? (arg1 ?? currentUid) : currentUid;
      const product = typeof arg1 === "string" || arg1 == null ? arg2 : arg1;
      if (!uid || !product?.id) {
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.log("[wishlist][warn] addRemote missing uid/product");
        }
        return [];
      }
      await addToWishlist(uid, product);
      return load(uid);
    },
    [currentUid, load]
  );

  const removeRemote = useCallback(
    async (arg1, arg2) => {
      const uid = typeof arg1 === "string" || arg1 == null ? (arg1 ?? currentUid) : currentUid;
      const productId =
        typeof arg1 === "string" || arg1 == null ? arg2 : arg1?.productId || arg1?.id || arg2;
      if (!uid || !productId) {
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.log("[wishlist][warn] removeRemote missing uid/productId");
        }
        return load(uid);
      }
      await removeFromWishlist(uid, productId);
      return load(uid);
    },
    [currentUid, load]
  );

  const checkIsWishlisted = useCallback(
    async (arg1, arg2) => {
      const uid = typeof arg1 === "string" || arg1 == null ? (arg1 ?? currentUid) : currentUid;
      const productId =
        typeof arg1 === "string" || arg1 == null ? arg2 : arg1?.productId || arg1?.id || arg2;
      if (!uid || !productId) {
        return false;
      }
      try {
        return await isWishlisted(uid, productId);
      } catch (error) {
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.log("[wishlist][error] isWishlisted:", error?.message || error);
        }
        return false;
      }
    },
    [currentUid]
  );

  const value = useMemo(
    () => ({
      items,
      addItem,
      removeItem,
      clear,
      sortByPriceAsc,
      sortByPriceDesc,
      resetOrder,
      contains,
      addRandomExtras,
      clearExtras,
      extraProducts: EXTRA_PRODUCTS,
      TEST_ITEM,
      // Remote helpers remain exported for targeted refresh or mutations outside this provider.
      load,
      add: addRemote,
      remove: removeRemote,
      isWishlisted: checkIsWishlisted,
    }),
    [
      items,
      addItem,
      removeItem,
      clear,
      sortByPriceAsc,
      sortByPriceDesc,
      resetOrder,
      contains,
      addRandomExtras,
      clearExtras,
      load,
      addRemote,
      removeRemote,
      checkIsWishlisted,
    ]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    if (__DEV__) {
      console.warn("useWishlist called outside of WishlistProvider; returning fallbacks.");
    }
    return {
      items: [],
      addItem: () => {},
      removeItem: () => {},
      clear: () => {},
      sortByPriceAsc: () => {},
      sortByPriceDesc: () => {},
      resetOrder: () => {},
      contains: () => false,
      addRandomExtras: () => {},
      clearExtras: () => {},
      extraProducts: EXTRA_PRODUCTS,
      TEST_ITEM,
      load: async () => [],
      add: async () => [],
      remove: async () => [],
      isWishlisted: async () => false,
    };
  }
  return context;
}

export function useWishlistTestItem() {
  const { TEST_ITEM: item } = useWishlist();
  return item;
}

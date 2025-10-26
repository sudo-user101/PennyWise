import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { addToWishlist, removeFromWishlist, getWishlist, isWishlisted } from "../src/services/wishlist";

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

  const removeItem = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);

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
    async (uid) => {
      if (!uid) {
        setItems([]);
        return [];
      }
      const rows = await getWishlist(uid);
      setItems(rows);
      return rows;
    },
    [setItems]
  );

  const addRemote = useCallback(
    async (uid, product) => {
      await addToWishlist(uid, product);
      return load(uid);
    },
    [load]
  );

  const removeRemote = useCallback(
    async (uid, productId) => {
      await removeFromWishlist(uid, productId);
      return load(uid);
    },
    [load]
  );

  const checkIsWishlisted = useCallback(async (uid, productId) => {
    return isWishlisted(uid, productId);
  }, []);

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
      // TODO(wishlist): Remote helpers available for future UI integration.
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

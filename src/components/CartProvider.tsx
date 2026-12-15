"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

export interface CartItem {
  id: string;
  slug: string;
  titleEs: string;
  titleEn: string;
  priceCents: number;
  coverImageUrl: string;
  fileVersion: string;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  hasItem: (id: string) => boolean;
  totalCents: number;
  count: number;
}

const STORAGE_KEY = "mesacraft_pnp_cart_v1";
const CART_EVENT = "mesacraft_cart_change";
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_CART;

function readCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_CART;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_CART;
    return cachedParsed;
  } catch {
    return EMPTY_CART;
  }
}

function writeCartSnapshot(nextItems: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(nextItems);
    cachedRaw = raw;
    cachedParsed = nextItems;
    window.localStorage.setItem(STORAGE_KEY, raw);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function subscribeCart(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(CART_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CART_EVENT, handler);
  };
}

const CartContext = createContext<CartContextValue | null>(null);

const EMPTY_OWNED_IDS: string[] = [];

export function CartProvider({
  children,
  ownedGameIds = EMPTY_OWNED_IDS,
}: {
  children: React.ReactNode;
  ownedGameIds?: string[];
}) {
  const items = useSyncExternalStore(
    subscribeCart,
    readCartSnapshot,
    () => EMPTY_CART
  );
  const [isOpen, setIsOpen] = useState(false);

  const ownedSet = useMemo(() => new Set(ownedGameIds), [ownedGameIds]);

  useEffect(() => {
    if (ownedSet.size === 0) return;
    const current = readCartSnapshot();
    const filtered = current.filter((item) => !ownedSet.has(item.id));
    if (filtered.length !== current.length) {
      writeCartSnapshot(filtered);
    }
  }, [ownedSet]);

  const addItem = useCallback(
    (item: CartItem) => {
      if (ownedSet.has(item.id)) return;
      const current = readCartSnapshot();
      if (!current.some((existing) => existing.id === item.id)) {
        writeCartSnapshot([...current, item]);
      }
      setIsOpen(true);
    },
    [ownedSet]
  );

  const removeItem = useCallback((id: string) => {
    const current = readCartSnapshot();
    writeCartSnapshot(current.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    writeCartSnapshot([]);
  }, []);

  const hasItem = useCallback(
    (id: string) => items.some((item) => item.id === id),
    [items]
  );

  const totalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.priceCents, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      removeItem,
      clearCart,
      hasItem,
      totalCents,
      count: items.length,
    }),
    [items, isOpen, addItem, removeItem, clearCart, hasItem, totalCents]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}

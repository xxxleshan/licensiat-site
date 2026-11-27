import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Корзина хранится в localStorage: { [productId]: { product, quantity } }
const CartContext = createContext(null);
const KEY = 'cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
  });

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(items)); }, [items]);

  const value = useMemo(() => {
    const list = Object.values(items);
    return {
      items: list,
      count: list.length,
      totalBottles: list.reduce((s, i) => s + i.quantity, 0),
      has: (id) => !!items[id],
      add: (product, quantity = 1) =>
        setItems((prev) => ({
          ...prev,
          [product.id]: { product, quantity: (prev[product.id]?.quantity || 0) + quantity },
        })),
      setQuantity: (id, quantity) =>
        setItems((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], quantity: Math.max(1, quantity) } } : prev)),
      remove: (id) => setItems((prev) => { const n = { ...prev }; delete n[id]; return n; }),
      clear: () => setItems({}),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);

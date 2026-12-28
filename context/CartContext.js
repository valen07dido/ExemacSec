'use client';

import React, { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import { addCartItem, sameCode } from '@/lib/cart';
export { getCartQuantity } from '@/lib/cart';

const CartContext = createContext();
const cartKey = 'genesis_cart';
const cartChanged = 'genesis-cart-changed';
const emptyCart = [];
let inMemoryCart;

function getCartSnapshot() {
  if (inMemoryCart !== undefined) return inMemoryCart;

  try {
    return window.localStorage.getItem(cartKey);
  } catch {
    return null;
  }
}

function getServerSnapshot() {
  return undefined;
}

function subscribeToCart(callback) {
  function handleStorage(event) {
    if (event.key === cartKey || event.key === null) callback();
  }

  window.addEventListener('storage', handleStorage);
  window.addEventListener(cartChanged, callback);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(cartChanged, callback);
  };
}

function parseCart(snapshot) {
  if (!snapshot) return emptyCart;

  try {
    const cart = JSON.parse(snapshot);
    return Array.isArray(cart) ? cart : emptyCart;
  } catch {
    return emptyCart;
  }
}

function updateCart(update) {
  const previousCart = parseCart(getCartSnapshot());
  const nextCart = update(previousCart);
  if (nextCart === previousCart) return;

  const snapshot = JSON.stringify(nextCart);
  try {
    window.localStorage.setItem(cartKey, snapshot);
    inMemoryCart = undefined;
  } catch {
    inMemoryCart = snapshot;
  }
  window.dispatchEvent(new Event(cartChanged));
}

function addToCart(product, amount) {
  updateCart(cart => addCartItem(cart, product, amount));
}

function setCartQuantity(codigo, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) return;
  updateCart((cart) => cart.map((item) => sameCode(item, codigo) ? { ...item, quantity } : item));
}

function removeFromCart(codigo) {
  updateCart((cart) => cart.filter((item) => !sameCode(item, codigo)));
}

function clearCart() {
  updateCart(() => emptyCart);
}

export function CartProvider({ children }) {
  const snapshot = useSyncExternalStore(subscribeToCart, getCartSnapshot, getServerSnapshot);
  const cart = useMemo(() => parseCart(snapshot), [snapshot]);
  const isLoaded = snapshot !== undefined;

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, setCartQuantity, clearCart, isLoaded }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

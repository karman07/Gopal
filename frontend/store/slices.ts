import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface CartItem { productId: string; slug: string; name: string; image?: string; packLabel: string; price: number; mrp?: number; qty: number; maxQty: number }
export interface User { id: string; phone?: string; name?: string; email?: string; avatar?: string; role: string; addresses?: unknown[]; isNew?: boolean; emailVerified?: boolean; dob?: string; gender?: string; altPhone?: string; dosha?: string; healthConcerns?: string[]; allergies?: string; emailUpdates?: boolean; memberSince?: string }

const key = (i: { productId: string; packLabel: string }) => `${i.productId}:${i.packLabel}`;

export const cartSlice = createSlice({
  name: "cart",
  initialState: { items: [] as CartItem[], open: false, hydrated: false },
  reducers: {
    hydrateCart(s, a: PayloadAction<CartItem[]>) { s.items = a.payload; s.hydrated = true; },
    addItem(s, a: PayloadAction<Omit<CartItem, "qty"> & { qty?: number }>) {
      const found = s.items.find((i) => key(i) === key(a.payload));
      const add = a.payload.qty ?? 1;
      if (found) found.qty = Math.min(found.maxQty, found.qty + add);
      else s.items.push({ ...a.payload, qty: Math.min(a.payload.maxQty, add) });
    },
    setQty(s, a: PayloadAction<{ productId: string; packLabel: string; qty: number }>) {
      const found = s.items.find((i) => key(i) === key(a.payload));
      if (!found) return;
      if (a.payload.qty <= 0) s.items = s.items.filter((i) => i !== found);
      else found.qty = Math.min(found.maxQty, a.payload.qty);
    },
    clearCart(s) { s.items = []; },
    openCart(s) { s.open = true; },
    closeCart(s) { s.open = false; },
  },
});

export const authSlice = createSlice({
  name: "auth",
  initialState: { token: null as string | null, user: null as User | null, modal: false, hydrated: false },
  reducers: {
    hydrateAuth(s, a: PayloadAction<{ token: string | null; user: User | null }>) { s.token = a.payload.token; s.user = a.payload.user; s.hydrated = true; },
    signedIn(s, a: PayloadAction<{ token: string; user: User }>) { s.token = a.payload.token; s.user = a.payload.user; s.modal = false; },
    updateUser(s, a: PayloadAction<User>) { s.user = a.payload; },
    signOut(s) { s.token = null; s.user = null; },
    openAuth(s) { s.modal = true; },
    closeAuth(s) { s.modal = false; },
  },
});

export const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: { ids: [] as string[] },
  reducers: {
    setWishlist(s, a: PayloadAction<string[]>) { s.ids = a.payload; },
    toggleLocal(s, a: PayloadAction<string>) { s.ids = s.ids.includes(a.payload) ? s.ids.filter((i) => i !== a.payload) : [...s.ids, a.payload]; },
  },
});

export const { hydrateCart, addItem, setQty, clearCart, openCart, closeCart } = cartSlice.actions;
export const { hydrateAuth, signedIn, updateUser, signOut, openAuth, closeAuth } = authSlice.actions;
export const { setWishlist, toggleLocal } = wishlistSlice.actions;

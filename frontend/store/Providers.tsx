"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Provider } from "react-redux";
import { api } from "@/lib/client";
import { makeStore, type AppStore } from "./index";
import { hydrateAuth, hydrateCart, setWishlist } from "./slices";

const CART_KEY = "gopal.cart";
const AUTH_KEY = "gopal.auth";

export default function Providers({ children }: { children: ReactNode }) {
  const ref = useRef<AppStore | null>(null);
  if (!ref.current) ref.current = makeStore();
  const store = ref.current;

  useEffect(() => {
    // restore persisted state after mount (avoids server/client markup mismatch)
    try {
      store.dispatch(hydrateCart(JSON.parse(localStorage.getItem(CART_KEY) ?? "[]")));
      const auth = JSON.parse(localStorage.getItem(AUTH_KEY) ?? "null");
      store.dispatch(hydrateAuth({ token: auth?.token ?? null, user: auth?.user ?? null }));
      if (auth?.token) {
        api<{ _id: string }[]>("/me/wishlist", { token: auth.token })
          .then((w) => store.dispatch(setWishlist(w.map((p) => p._id))))
          .catch(() => undefined);
      }
    } catch {
      store.dispatch(hydrateCart([]));
      store.dispatch(hydrateAuth({ token: null, user: null }));
    }
    let prev = store.getState();
    return store.subscribe(() => {
      const s = store.getState();
      if (s.cart.hydrated && s.cart.items !== prev.cart.items) localStorage.setItem(CART_KEY, JSON.stringify(s.cart.items));
      if (s.auth.hydrated && (s.auth.token !== prev.auth.token || s.auth.user !== prev.auth.user)) {
        if (s.auth.token) localStorage.setItem(AUTH_KEY, JSON.stringify({ token: s.auth.token, user: s.auth.user }));
        else localStorage.removeItem(AUTH_KEY);
      }
      prev = s;
    });
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}

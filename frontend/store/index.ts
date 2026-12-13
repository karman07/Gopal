import { configureStore } from "@reduxjs/toolkit";
import { authSlice, cartSlice, wishlistSlice } from "./slices";

export const makeStore = () =>
  configureStore({
    reducer: { cart: cartSlice.reducer, auth: authSlice.reducer, wishlist: wishlistSlice.reducer },
    // Dev-only invariant checks use Math.random(), which Cache Components flags during prerender.
    middleware: (getDefault) => getDefault({ immutableCheck: false, serializableCheck: false, actionCreatorCheck: false }),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

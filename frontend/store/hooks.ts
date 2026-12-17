"use client";

import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./index";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const selectCount = (s: RootState) => s.cart.items.reduce((n, i) => n + i.qty, 0);
export const selectSubtotal = (s: RootState) => s.cart.items.reduce((n, i) => n + i.price * i.qty, 0);

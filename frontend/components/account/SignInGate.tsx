"use client";

import type { ReactNode } from "react";
import EmptyState from "@/components/EmptyState";
import { useAppDispatch } from "@/store/hooks";
import { openAuth } from "@/store/slices";
import { useAuth } from "./useAuthReady";

export default function SignInGate({ children, message = "Please sign in to continue." }: { children: (auth: { token: string }) => ReactNode; message?: string }) {
  const dispatch = useAppDispatch();
  const { token, ready } = useAuth();
  if (!ready) return <div className="h-60 animate-pulse rounded-2xl bg-surface" />;
  if (!token) {
    return (
      <EmptyState kind="signin" title={message} text="It takes a few seconds: just your mobile number." cta="Sign in with phone" onClick={() => dispatch(openAuth())} href="#" />
    );
  }
  return <>{children({ token })}</>;
}

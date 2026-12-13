"use client";

import { useAppSelector } from "@/store/hooks";

/** `ready` is false until persisted auth has been restored, so pages don't flash "signed out". */
export function useAuth() {
  const { token, user, hydrated } = useAppSelector((s) => s.auth);
  return { token, user, ready: hydrated };
}

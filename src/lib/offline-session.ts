import type { User } from "@supabase/supabase-js";
import { hydrate, type QueryClient, type DehydratedState } from "@tanstack/react-query";
import { isAllowedEmail } from "./allowlist";
import { deleteWalletPhoto } from "@/utils/walletPhotoCache";

export const OFFLINE_IDENTITY_KEY = "mb_offline_identity_v1";
export const OFFLINE_CACHE_KEY = "mb_offline_cache_v1";
export const OFFLINE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function saveVerifiedOfflineUser(user: User): void {
  if (!isAllowedEmail(user.email)) return;
  try {
    localStorage.setItem(OFFLINE_IDENTITY_KEY, JSON.stringify({ user, verifiedAt: Date.now() }));
  } catch {
    /* device storage may be full */
  }
}

export function readVerifiedOfflineUser(): User | null {
  try {
    const saved = JSON.parse(localStorage.getItem(OFFLINE_IDENTITY_KEY) ?? "null");
    if (
      !saved?.user?.id ||
      !isAllowedEmail(saved.user.email) ||
      typeof saved.verifiedAt !== "number" ||
      saved.verifiedAt > Date.now() ||
      Date.now() - saved.verifiedAt > OFFLINE_MAX_AGE
    )
      return null;
    return saved.user as User;
  } catch {
    return null;
  }
}

// Only a cache belonging to this verified login and its shared space may hydrate.
export function readOfflineState(userId: string): DehydratedState | null {
  try {
    const saved = JSON.parse(localStorage.getItem(OFFLINE_CACHE_KEY) ?? "null");
    if (
      !saved?.clientState ||
      !Array.isArray(saved.clientState.queries) ||
      typeof saved.timestamp !== "number" ||
      Date.now() - saved.timestamp > OFFLINE_MAX_AGE
    )
      return null;
    const space = saved.clientState.queries.find(
      (q: { queryKey?: unknown[] }) => q.queryKey?.[0] === "space",
    )?.state?.data;
    if (!space || space.userId !== userId || saved.buster !== space.ownerId) return null;
    return saved.clientState as DehydratedState;
  } catch {
    return null;
  }
}

export function restoreOfflineState(client: QueryClient, userId: string): void {
  const saved = readOfflineState(userId);
  if (saved) hydrate(client, saved);
}

export function clearOfflineAccount(): void {
  localStorage.removeItem(OFFLINE_IDENTITY_KEY);
  localStorage.removeItem(OFFLINE_CACHE_KEY);
  void deleteWalletPhoto().catch(() => undefined);
}

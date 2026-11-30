// The shared family space: a partner who accepted an invite works in the owner's space.
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { readOfflineState, readVerifiedOfflineUser } from "@/lib/offline-session";

export const spaceKey = ["space"] as const;

export interface Space {
  userId: string;
  email: string;
  ownerId: string;
  isMember: boolean;
}

function cachedSpace(): Space | null {
  const user = readVerifiedOfflineUser();
  const saved = user ? readOfflineState(user.id) : null;
  const space = saved?.queries.find((query) => query.queryKey[0] === "space")?.state.data;
  if (space && typeof space === "object" && "ownerId" in space && "userId" in space && "email" in space && "isMember" in space) return space as Space;
  return null;
}

// A failed request without an HTTP status (or a 5xx) means a bad connection, not a sign-out.
const isNetworkFailure = (error: unknown) => {
  const status = (error as { status?: number } | null)?.status;
  return !status || status >= 500;
};

export async function fetchSpace(): Promise<Space> {
  const offline = () => {
    const space = cachedSpace();
    if (space) return space;
    throw new Error("Reconnectez-vous pour charger votre espace sur cet appareil.");
  };
  if (!navigator.onLine) return offline();
  try {
    const { data: auth, error } = await supabase.auth.getUser();
    if (error) throw error;
    const user = auth.user;
    if (!user) throw Object.assign(new Error("Connexion requise"), { status: 401 });
    const { data: owner, error: rpcError } = await supabase.rpc("current_space_owner");
    if (rpcError) throw rpcError;
    const ownerId = owner ?? user.id;
    return { userId: user.id, email: user.email ?? "", ownerId, isMember: ownerId !== user.id };
  } catch (error) {
    // Weak signal: keep working from this device's verified copy instead of failing.
    if (isNetworkFailure(error) && cachedSpace()) return offline();
    throw error;
  }
}

export async function currentSpaceOwnerId(): Promise<string> {
  return (await fetchSpace()).ownerId;
}

export function useSpace() {
  return useQuery({ queryKey: spaceKey, queryFn: fetchSpace, staleTime: 60_000 });
}

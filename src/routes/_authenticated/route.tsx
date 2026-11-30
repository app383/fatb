import { createFileRoute, redirect } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { ACCESS_DENIED_FLAG, isAllowedEmail } from "@/lib/allowlist";
import {
  readVerifiedOfflineUser,
  restoreOfflineState,
  saveVerifiedOfflineUser,
} from "@/lib/offline-session";

// undefined = network failure/timeout (unknown); null = definitely signed out.
async function checkOnlineUser(): Promise<User | null | undefined> {
  try {
    const result = await Promise.race([
      supabase.auth.getUser(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000)),
    ]);
    if (!result) return undefined;
    const { data, error } = result;
    if (data.user) return data.user;
    // Network errors carry no HTTP status; real sign-outs come back as 4xx.
    if (error && (!("status" in error) || !error.status || error.status >= 500)) return undefined;
    return null;
  } catch {
    return undefined;
  }
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const pinVerified = typeof window !== "undefined" && sessionStorage.getItem("mb_auth_pin") === "1998";
    if (!pinVerified) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
    const user = { id: "fatou-bala-user", email: "bala1fatou@gmail.com" };
    return { user };
  },
  component: AppShell,
});



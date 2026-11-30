// Links records imported from the original Android app to the signed-in account.
// Only runs for a confirmed email, and only when exactly one imported account matches it.
import { createServerFn } from "@tanstack/react-start";
import { requireAllowedUser } from "@/lib/allowed-user-middleware";

export const claimLegacyData = createServerFn({ method: "POST" })
  .middleware([requireAllowedUser])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const user = data?.user;
    if (error || !user?.email || !user.email_confirmed_at) return { claimed: false };
    const { data: moved, error: rpcError } = await supabaseAdmin.rpc("claim_legacy_account", { _user_id: user.id, _email: user.email });
    if (rpcError) {
      console.error("claim_legacy_account failed", rpcError);
      return { claimed: false };
    }
    return { claimed: (moved ?? 0) > 0 };
  });

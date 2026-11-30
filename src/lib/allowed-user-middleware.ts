// Server-function middleware: a valid session AND an allowlisted email.
import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ACCESS_DENIED_MESSAGE, isAllowedEmail } from "@/lib/allowlist";

export const requireAllowedUser = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const email = (context.claims as { email?: unknown }).email;
    if (!isAllowedEmail(typeof email === "string" ? email : null)) throw new Error(ACCESS_DENIED_MESSAGE);
    return next();
  });

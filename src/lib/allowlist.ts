// The only email addresses allowed to use the app. The database enforces the same
// list (public.is_allowed_email), so keep both in sync.
export const ALLOWED_EMAILS = ["bala1fatou@gmail.com", "410bala@gmail.com", "app@balatec.com"] as const;

export const ACCESS_DENIED_MESSAGE =
  "Accès refusé : cette adresse e-mail n'est pas autorisée à accéder à cette application.";

/** sessionStorage flag set before redirecting to /auth so the denial banner survives OAuth redirects. */
export const ACCESS_DENIED_FLAG = "mb_access_denied";

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (typeof email !== "string") return false;
  return (ALLOWED_EMAILS as readonly string[]).includes(email.toLowerCase().trim());
}

/** True when an auth error comes from the database refusing an unlisted email. */
export function isAllowlistRejection(message: string | null | undefined): boolean {
  const m = (message ?? "").toLowerCase();
  return m.includes("not authorized to use this app") || m.includes("database error saving new user") || m.includes("email_not_allowed");
}

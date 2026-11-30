// Shared by the browser registrar, build configuration and policy tests.
export const OFFLINE_ROUTES = [
  "/",
  "/auth",
  "/today",
  "/pregnant",
  "/medication-safety",
  "/pregnancy-tools",
  "/search",
  "/health-tracking",
  "/contraction-timer",
  "/journal",
  "/wallet",
  "/expenses",
  "/settings",
  "/week",
  "/stats",
  "/kicks",
  "/log",
  "/baby",
  "/agenda",
  "/ivf",
  "/couple",
  "/bag",
  "/checklist",
  "/roadmap",
  "/knowledge",
  "/newborn",
  "/reset-password",
];
export const NAVIGATION_TIMEOUT_SECONDS = 2.5;

export function mustDisableOffline({
  production,
  framed,
  hostname,
  search,
}: {
  production: boolean;
  framed: boolean;
  hostname: string;
  search: string;
}): boolean {
  const host = hostname.toLowerCase();
  const lovableHost = /\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const label = host.split(".")[0] ?? "";
  const preview =
    lovableHost &&
    (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) ||
      /^project--.+-dev$/.test(label) ||
      /^live--[0-9a-f-]{36}(?:-thr_[a-z0-9]+)?$/.test(label));
  return (
    !production ||
    framed ||
    preview ||
    /(^|\.)(?:lovableproject\.com|lovableproject-dev\.com|beta\.lovable\.dev)$/.test(host) ||
    new URLSearchParams(search).get("sw") === "off"
  );
}

export function isCacheableNavigation(url: URL, origin: string): boolean {
  return (
    url.origin === origin &&
    !/^\/(?:api(?:\/|$)|~oauth(?:\/|$)|auth\/callback(?:\/|$)|join(?:\/|$))/.test(url.pathname) &&
    !["code", "access_token", "refresh_token", "error"].some((key) => url.searchParams.has(key))
  );
}

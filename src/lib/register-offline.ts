import { mustDisableOffline, OFFLINE_ROUTES } from "./pwa-policy";

// The sole app-shell service worker registrar. No registration in previews or dev.
export async function registerOfflineShell(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  if (
    mustDisableOffline({
      production: import.meta.env.PROD,
      framed: window.self !== window.top,
      hostname: window.location.hostname,
      search: window.location.search,
    })
  ) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((registration) =>
          [registration.active, registration.waiting, registration.installing].some(
            (worker) => worker && new URL(worker.scriptURL).pathname === "/sw.js",
          ),
        )
        .map((registration) => registration.unregister()),
    );
    return;
  }
  const registration = await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  });
  // autoUpdate: check when the app returns to the foreground, without reload loops.
  const update = () => {
    if (navigator.onLine && document.visibilityState === "visible")
      void registration.update().catch(() => {});
  };
  document.addEventListener("visibilitychange", update);
  const warm = async () => {
    if (!navigator.onLine) return;
    await navigator.serviceWorker.ready;
    // generateSW precaches every route and bundle on install; these fetches also warm
    // NetworkFirst's exact-path navigation cache after the worker takes control.
    for (const path of OFFLINE_ROUTES) {
      if (!navigator.onLine) break;
      await fetch(path, { credentials: "omit", headers: { Accept: "text/html" } }).catch(() => {});
    }
  };
  void warm();
  window.addEventListener("online", () => {
    void warm();
  });
}

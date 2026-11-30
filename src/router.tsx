import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  // offlineFirst: show cached data and retry when the connection returns.
  const queryClient = new QueryClient({ defaultOptions: { queries: { networkMode: "offlineFirst", gcTime: 1000 * 60 * 60 * 24 * 7 }, mutations: { networkMode: "offlineFirst" } } });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};

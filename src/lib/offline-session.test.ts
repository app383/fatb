import { beforeEach, describe, expect, it, vi, afterEach } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import {
  clearOfflineAccount,
  OFFLINE_CACHE_KEY,
  OFFLINE_IDENTITY_KEY,
  OFFLINE_MAX_AGE,
  readOfflineState,
  readVerifiedOfflineUser,
  restoreOfflineState,
} from "./offline-session";

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-20T21:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
});
const saveUser = (email: string, age = 0) =>
  localStorage.setItem(
    OFFLINE_IDENTITY_KEY,
    JSON.stringify({ user: { id: "bala", email }, verifiedAt: Date.now() - age }),
  );
function saveCache(userId = "bala", ownerId = "fatou", buster = "fatou") {
  localStorage.setItem(
    OFFLINE_CACHE_KEY,
    JSON.stringify({
      timestamp: Date.now(),
      buster,
      clientState: {
        mutations: [],
        queries: [
          {
            queryKey: ["space"],
            queryHash: '["space"]',
            state: {
              data: { userId, ownerId, email: "410bala@gmail.com", isMember: true },
              status: "success",
              dataUpdatedAt: Date.now(),
            },
          },
          {
            queryKey: ["profile"],
            queryHash: '["profile"]',
            state: {
              data: { user_id: ownerId, profile_name: "Fatou" },
              status: "success",
              dataUpdatedAt: Date.now(),
            },
          },
        ],
      },
    }),
  );
}
describe("offline private access", () => {
  it("accepts only the exact three permitted emails after verification", () => {
    for (const email of ["bala1fatou@gmail.com", "410bala@gmail.com", "app@balatec.com"]) {
      saveUser(email);
      expect(readVerifiedOfflineUser()?.email).toBe(email);
    }
    saveUser("outsider@gmail.com");
    expect(readVerifiedOfflineUser()).toBeNull();
    localStorage.clear();
    expect(readVerifiedOfflineUser()).toBeNull();
  });
  it("does not treat an old verification as indefinite offline access", () => {
    saveUser("410bala@gmail.com", OFFLINE_MAX_AGE + 1);
    expect(readVerifiedOfflineUser()).toBeNull();
  });
  it("restores the linked partner's shared profile before page reads", () => {
    saveCache();
    const client = new QueryClient();
    restoreOfflineState(client, "bala");
    expect(client.getQueryData(["profile"])).toEqual({ user_id: "fatou", profile_name: "Fatou" });
    client.clear();
  });
  it("never restores another login's or another space's data", () => {
    saveCache("other");
    expect(readOfflineState("bala")).toBeNull();
    saveCache("bala", "new-space", "fatou");
    expect(readOfflineState("bala")).toBeNull();
  });
  it("clears saved access and private records on sign-out", () => {
    saveUser("410bala@gmail.com");
    saveCache();
    clearOfflineAccount();
    expect(readVerifiedOfflineUser()).toBeNull();
    expect(readOfflineState("bala")).toBeNull();
  });
});

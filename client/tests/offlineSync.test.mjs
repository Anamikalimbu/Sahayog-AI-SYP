import test from "node:test";
import assert from "node:assert/strict";

import {
  computeBackoffMs,
  ensureClientUuid,
  getOfflineQueue,
  queueOfflineReport,
  flushOfflineQueue,
  clearOfflineUserCaches,
} from "../lib/offlineSync.js";
import {
  INSTALL_DISMISS_DURATION_MS,
  dismissInstallBanner,
  isInstallBannerDismissed,
  isSecureSwContext,
} from "../lib/pwaUtils.js";

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function setupBrowserGlobals(online = true) {
  const storage = createMockStorage();
  const dispatched = [];
  globalThis.localStorage = storage;
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };
  globalThis.window = {
    localStorage: storage,
    dispatchEvent: (ev) => dispatched.push(ev),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  Object.defineProperty(globalThis, "navigator", {
    value: { onLine: online },
    configurable: true,
    writable: true,
  });
  return { storage, dispatched };
}

test("computeBackoffMs uses exponential backoff capped at 60 seconds", () => {
  assert.equal(computeBackoffMs(0), 1000);
  assert.equal(computeBackoffMs(1), 2000);
  assert.equal(computeBackoffMs(2), 4000);
  assert.equal(computeBackoffMs(5), 32000);
  assert.equal(computeBackoffMs(6), 60000);
  assert.equal(computeBackoffMs(12), 60000);
});

test("ensureClientUuid preserves supplied ID and generates unique IDs when omitted", () => {
  assert.equal(ensureClientUuid("fixed-id-123"), "fixed-id-123");
  const a = ensureClientUuid();
  const b = ensureClientUuid();
  assert.ok(a && b && a !== b);
});

test("queueOfflineReport deduplicates by client_uuid and flushOfflineQueue prevents concurrent duplicate POSTs", async () => {
  setupBrowserGlobals(true);
  localStorage.clear();

  const item1 = queueOfflineReport({ client_uuid: "cid-1", description: "River rising" });
  queueOfflineReport({ client_uuid: "cid-1", description: "River rising" });
  queueOfflineReport({ client_uuid: "cid-2", description: "Bridge blocked" });

  assert.equal(item1.client_uuid, "cid-1");
  assert.equal(getOfflineQueue().length, 2);

  const postedIds = [];
  const slowApi = {
    post: async (_path, body) => {
      postedIds.push(body.client_uuid);
      await new Promise((r) => setTimeout(r, 25));
      return { public_id: "SG-TEST" };
    },
  };

  // Concurrent flush calls share the single active flush promise
  const [res1, res2] = await Promise.all([
    flushOfflineQueue(slowApi),
    flushOfflineQueue(slowApi),
  ]);

  assert.equal(res1.synced, 2);
  assert.equal(res2.synced, 2);
  assert.deepEqual(postedIds, ["cid-1", "cid-2"]);
  assert.equal(getOfflineQueue().length, 0);
});

test("flushOfflineQueue treats HTTP 409 as already synced and schedules backoff on transient errors", async () => {
  setupBrowserGlobals(true);
  localStorage.clear();

  queueOfflineReport({ client_uuid: "dup-on-server", description: "Already submitted" });
  queueOfflineReport({ client_uuid: "transient-fail", description: "Network blip" });

  const mockApi = {
    post: async (_path, body) => {
      if (body.client_uuid === "dup-on-server") {
        const err = new Error("Duplicate client_uuid");
        err.status = 409;
        throw err;
      }
      const err = new Error("Network failure");
      err.status = 0;
      throw err;
    },
  };

  const res = await flushOfflineQueue(mockApi);
  assert.equal(res.synced, 1);
  assert.equal(res.failed, 1);

  const remaining = getOfflineQueue();
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].client_uuid, "transient-fail");
  assert.equal(remaining[0].attempts, 1);
  assert.ok(remaining[0].next_retry_at > Date.now());

  // Clean up scheduled retry timer by clearing caches on simulated logout
  await clearOfflineUserCaches();
  assert.equal(getOfflineQueue().length, 0);
});

test("14-day install dismissal helper and HTTPS security context check", () => {
  const storage = createMockStorage();
  const t0 = 1_700_000_000_000;

  assert.equal(isInstallBannerDismissed(storage, t0), false);
  dismissInstallBanner(storage, t0);
  assert.equal(isInstallBannerDismissed(storage, t0 + 1000), true);
  assert.equal(
    isInstallBannerDismissed(storage, t0 + INSTALL_DISMISS_DURATION_MS - 1),
    true
  );
  assert.equal(
    isInstallBannerDismissed(storage, t0 + INSTALL_DISMISS_DURATION_MS + 1),
    false
  );

  assert.equal(isSecureSwContext({ protocol: "https:", hostname: "sahayog.example.org" }), true);
  assert.equal(isSecureSwContext({ protocol: "http:", hostname: "localhost" }), true);
  assert.equal(isSecureSwContext({ protocol: "http:", hostname: "127.0.0.1" }), true);
  assert.equal(isSecureSwContext({ protocol: "http:", hostname: "example.com" }), false);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const worker = readFileSync(
  new URL("../scripts/worker.js", import.meta.url),
  "utf8",
);
function harness() {
  const handlers = {},
    deleted = [],
    origin = "https://game.example";
  const files = {
    "/index.html": "sha256-example",
    "/stillwater.mp3": "sha256-sound",
  };
  const cache = { addAll: async () => {} };
  let activated = false;
  const caches = {
    open: async () => cache,
    keys: async () => [
      "another-app",
      "fuse-luminous-prior",
      "fuse-luminous-now",
    ],
    delete: async (key) => deleted.push(key),
    match: async (path, options) =>
      options.cacheName === "fuse-luminous-now" ? path : undefined,
  };
  const self = {
    location: { origin },
    clients: { claim: async () => {} },
    skipWaiting: async () => {
      activated = true;
    },
    addEventListener: (name, fn) => (handlers[name] = fn),
  };
  const context = {
    self,
    files,
    caches,
    revision: "now",
    URL,
    AbortSignal,
    Request: class extends Request {
      constructor(path, options) {
        super(new URL(path, origin), options);
      }
    },
    fetch: async () => {
      throw new Error("offline");
    },
  };
  runInNewContext(worker, context);
  function fire(name, path = "/", options = {}) {
    let result;
    const capture = (promise) => {
      result = promise;
    };
    handlers[name]({
      waitUntil: capture,
      respondWith: capture,
      request: {
        url: new URL(path, origin).href,
        method: "GET",
        mode: "navigate",
        headers: new Headers(),
        ...options,
      },
    });
    return result;
  }
  return { cache, fire, deleted, context, activated: () => activated };
}
test("incomplete downloads leave the active version in place", async () => {
  const app = harness();
  app.cache.addAll = async (requests) => {
    assert.equal(requests.length, 2);
    assert.equal(requests[1].integrity, "sha256-sound");
    throw new Error("interrupted");
  };
  await assert.rejects(app.fire("install"), /interrupted/);
  assert.equal(app.activated(), false);
  assert.deepEqual(app.deleted, []);
});
test("successful upgrades only clean up old Luminous packages", async () => {
  const app = harness();
  await app.fire("install");
  assert.equal(app.activated(), false);
  assert.deepEqual(app.deleted, []);
  await app.fire("activate");
  assert.deepEqual(app.deleted, ["fuse-luminous-prior"]);
});
test("return visits use the direct homepage response even when index.html redirects", async () => {
  const { cache, fire } = harness();
  const stored = new Map();
  cache.addAll = async (requests) => {
    for (const request of requests) {
      const path = new URL(request.url).pathname;
      assert.notEqual(path, "/index.html");
      assert.equal(request.redirect, "error");
      stored.set(path, request.integrity);
    }
  };
  await fire("install");
  for (const path of ["/", "/?launch", "/index.html"]) {
    assert.equal(stored.get(await fire("fetch", path)), "sha256-example");
  }
});
test("navigation and audio stay on the installed build even during partial deployments", async () => {
  const { context, fire } = harness();
  assert.equal(await fire("fetch", "/?launch"), "/");
  assert.equal(
    await fire("fetch", "/stillwater.mp3", { mode: "cors" }),
    "/stillwater.mp3",
  );
  context.fetch = async () => new Response("busy", { status: 503 });
  assert.equal(await fire("fetch"), "/");
  context.fetch = async () => new Response("updated");
  assert.equal(await fire("fetch"), "/");
});
test("fall back to the network if the cache is unavailable", async () => {
  const { context, fire } = harness();
  context.fetch = async () => new Response("online");
  context.caches.match = async () => {
    throw new Error("storage unavailable");
  };
  assert.equal(await (await fire("fetch")).text(), "online");
});
test("only handle game resources on this origin", () => {
  const { fire } = harness();
  assert.equal(fire("fetch", "/api"), undefined);
  assert.equal(fire("fetch", "https://other.example/index.html"), undefined);
  assert.equal(fire("fetch", "/", { method: "POST" }), undefined);
  assert.equal(
    fire("fetch", "/stillwater.mp3", {
      headers: new Headers({ range: "bytes=5-" }),
    }),
    undefined,
  );
});

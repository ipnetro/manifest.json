import test from "node:test";
import assert from "node:assert/strict";
import worker, { transformManifest } from "./worker.js";

const sampleManifest = {
  id: "com.nuvio.tmdb.catalogs",
  name: "Nuvio Catalog Addon",
  version: "1.2.0",
  catalogs: [
    { type: "movie", id: "popular-movies", name: "Popular Movies", extra: [{ name: "skip" }] },
    { type: "series", id: "popular-series", name: "Popular Series" },
  ],
};

test("hides movie descriptors while retaining every catalog and series visibility", () => {
  const result = transformManifest(sampleManifest);
  assert.equal(result.catalogs.length, sampleManifest.catalogs.length);
  assert.equal(result.catalogs[0].showInHome, false);
  assert.deepEqual(result.catalogs[1], sampleManifest.catalogs[1]);
  assert.equal(result.catalogs[0].id, "popular-movies");
  assert.deepEqual(result.catalogs[0].extra, sampleManifest.catalogs[0].extra);
  assert.equal(result.version, "1.2.1");
  assert.notEqual(result.id, sampleManifest.id);
});

test("passes catalog requests to the fixed upstream and transforms manifests", async (t) => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (input) => {
    requestedUrl = String(input);
    if (requestedUrl.endsWith("/manifest.json")) {
      return Response.json(sampleManifest);
    }
    return Response.json({ metas: [{ id: "tmdb:1" }] });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const manifestResponse = await worker.fetch(new Request("https://worker.test/manifest.json"));
  const manifest = await manifestResponse.json();
  assert.equal(manifest.catalogs[0].showInHome, false);
  assert.equal(requestedUrl, "https://catalog.nuvio.tv/manifest.json");

  const catalogResponse = await worker.fetch(new Request("https://worker.test/catalog/movie/popular-movies.json?skip=20"));
  assert.deepEqual(await catalogResponse.json(), { metas: [{ id: "tmdb:1" }] });
  assert.equal(requestedUrl, "https://catalog.nuvio.tv/catalog/movie/popular-movies.json?skip=20");
});


test("passes the root page through instead of parsing it as a manifest", async (t) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("<html>configure</html>", { headers: { "content-type": "text/html" } });
  t.after(() => { globalThis.fetch = originalFetch; });

  const res = await worker.fetch(new Request("https://worker.test/"));
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "<html>configure</html>");
});

test("returns 502 when the upstream cannot be reached", async (t) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError("network down"); };
  t.after(() => { globalThis.fetch = originalFetch; });

  const res = await worker.fetch(new Request("https://worker.test/manifest.json"));
  assert.equal(res.status, 502);
});

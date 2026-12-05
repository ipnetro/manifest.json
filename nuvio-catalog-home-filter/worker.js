const UPSTREAM_ORIGIN = "https://catalog.nuvio.tv";

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export function transformManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || !Array.isArray(manifest.catalogs)) {
    throw new TypeError("Upstream response is not a catalog addon manifest");
  }

  return {
    ...manifest,
    id: "com.nuvio.tmdb.catalogs.home-filtered",
    name: "Nuvio Catalog Addon (Home filtered)",
    version: "1.2.1",
    catalogs: manifest.catalogs.map((catalog) =>
      catalog?.type === "movie" ? { ...catalog, showInHome: false } : catalog,
    ),
  };
}

function response(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: { ...corsHeaders, ...headers },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return response(null, 204);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return response("Method not allowed", 405, { allow: "GET, HEAD, OPTIONS" });
    }

    // Only fixed-origin paths are forwarded, so this endpoint cannot be used as an open proxy.
    const upstreamUrl = new URL(`${url.pathname}${url.search}`, UPSTREAM_ORIGIN);
    let upstream;
    try {
      upstream = await fetch(upstreamUrl, {
        method: request.method,
        headers: { accept: request.headers.get("accept") ?? "application/json" },
        redirect: "follow",
      });
    } catch (error) {
      return response(`Upstream request failed: ${error.message}`, 502, {
        "content-type": "text/plain; charset=utf-8",
      });
    }

    // Only manifest.json is rewritten; "/" on the upstream is not a manifest and passes through.
    const isManifest = url.pathname.endsWith("/manifest.json");
    if (!isManifest || !upstream.ok || request.method === "HEAD") {
      return response(upstream.body, upstream.status, {
        "content-type": upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
        "cache-control": "no-store",
      });
    }

    let manifest;
    try {
      manifest = transformManifest(await upstream.json());
    } catch (error) {
      return response(`Could not transform upstream manifest: ${error.message}`, 502, {
        "content-type": "text/plain; charset=utf-8",
      });
    }

    return response(JSON.stringify(manifest), 200, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    });
  },
};


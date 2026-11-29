# Nuvio Catalog Home Filter

A Cloudflare Worker proxy for the official Nuvio Catalog Addon. It forwards catalog requests to `catalog.nuvio.tv` and changes only the addon manifest: all movie catalogs remain declared and receive `showInHome: false`; series catalog descriptors pass through unchanged.

## Nuvio Desktop compatibility

`showInHome` is a real Nuvio catalog-descriptor field. However, the current public NuvioDesktop source does not parse that field into its catalog model, and its Home catalog builder does not filter descriptors by it. As a result, this Worker cannot hide movie rows in Nuvio Desktop builds with that behavior, even when the returned JSON is correct. The Desktop app must honor `showInHome` for a manifest-only solution to work there.

The proxy does not remove movie catalog descriptors or rewrite their IDs. That preserves their availability to clients that resolve collection sources from the addon manifest. Do not use the app's local Home visibility switches as a substitute if you need a server-side, manifest-driven result.

## Deploy

1. Create a Cloudflare account and install Node.js plus Wrangler (`npm install --global wrangler`).
2. From this directory, run `wrangler login`, then `wrangler deploy`.
3. Wrangler prints a Worker URL such as `https://nuvio-catalog-home-filter.<account>.workers.dev`.
4. In a Nuvio client that honors `showInHome`, remove the original **Nuvio Catalog Addon** and add `<Worker URL>/manifest.json`.

The proxy uses a distinct addon ID and version `1.2.1`. Remove the original addon to avoid duplicate catalogs. Movie catalog IDs remain in the manifest and their catalog requests pass through to the official service.

## Local checks

Run `npm test` to check the manifest transformation and request proxy behavior without contacting Cloudflare. The live upstream can be checked with `curl https://catalog.nuvio.tv/manifest.json`.

## Notes

- The Worker forwards request paths and query parameters to the fixed upstream origin, including catalog and metadata requests.
- It does not store TMDB data, credentials, or user-specific settings.
- This project does not include or redistribute the upstream service.

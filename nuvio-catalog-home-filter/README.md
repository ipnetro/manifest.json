# Nuvio Catalog Home Filter

A Cloudflare Worker proxy for the official Nuvio Catalog Addon. It forwards catalog requests to `catalog.nuvio.tv` and changes only the addon manifest: all movie catalogs remain declared and available, but receive the Nuvio-supported `showInHome: false` flag. Series catalog descriptors are passed through unchanged.

## Deploy

1. Create a Cloudflare account and install Node.js plus Wrangler (`npm install --global wrangler`).
2. From this directory, run `wrangler login`, then `wrangler deploy`.
3. Wrangler prints a Worker URL such as `https://nuvio-catalog-home-filter.<account>.workers.dev`.
4. In Nuvio, remove the original **Nuvio Catalog Addon** and add `<Worker URL>/manifest.json`.

The proxy uses a distinct addon ID and version `1.2.1`, so Nuvio treats it as a separate addon and refreshes its cached catalog definitions. Remove the original addon to avoid duplicate Home rows. Keep using the movie catalog IDs in collections; they remain in the manifest and their catalog requests pass through to the official service.

## Local checks

Run `npm test` to check the manifest transformation and request proxy behavior without contacting Cloudflare. The live upstream can be checked with `curl https://catalog.nuvio.tv/manifest.json`.

## Notes

- The Worker forwards request paths and query parameters to the fixed upstream origin, including catalog and metadata requests.
- It does not store TMDB data, credentials, or user-specific settings.
- This project does not include or redistribute the upstream service.


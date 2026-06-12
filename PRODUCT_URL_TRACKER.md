# Product URL Import — Status & Testing Tracker

Branch: `feat/product-url` · Built: 2026-06-11 · Status: **implementation complete, manual testing pending**

## What was built

Users can paste a URL instead of uploading a file anywhere an image upload slot exists. Direct image URLs are fetched server-side, validated, and stored like normal uploads. Product page URLs (Shopify or any page with og:image/JSON-LD) are parsed for candidate images — activation shows a thumbnail picker and prefills the product name from the page title; studio slots auto-take the first image.

### File map

| Area | Files |
|---|---|
| SSRF-hardened fetcher | `src/lib/uploads/safe-fetch.ts` (private-IP blocking per redirect hop, max 3 hops, streaming size cap, magic-byte sniffing) |
| Shared ingest helpers | `src/lib/uploads/ingest.ts` (extracted from `/api/upload`) |
| Page parsing | `src/lib/uploads/page-parse.ts` (Shopify `.json` fast path → JSON-LD Product → og:image → twitter:image) |
| Resolve + ingest API | `src/app/api/resolve-url/route.ts` (image → store `visible=true`; page → candidates; friendly error mapping) |
| Hardened piped path | `src/app/api/upload/route.ts` (same contract, now uses safeFetch; piped assets stay `visible=false`) |
| Client lib | `src/app/(app)/studio/_lib/upload-media.ts` (`resolveUrl`, `importImageFromUrl`), `_lib/use-url-import.ts` (hook: resolving state + toasts) |
| UploadZone primitive | `_components/ui/UploadZone.tsx` (`onUrl`/`urlResolving` props, "or paste a link" affordance, smart paste) |
| Studio forms | `VideoImageUploader.tsx` (frames + refs), `ImageRemixForm.tsx`, `VideoLipSyncForm.tsx` |
| Activation | `modal/activation/StepUpload.tsx` (link/resolving/picking modes, candidate grid), `modal/ActivationModal.tsx` (productName prefill) |
| CSS | `shell.css` (`.upload__url-*`, `.activation__candidates`, `.activation__candidate`, `.activation__link-back`) |

## Already verified (automated)

- [x] `tsc --noEmit` clean; lint has no new errors in touched files
- [x] SSRF suite: metadata IP (169.254.169.254), localhost, `10.x`, `[::1]`, `ftp://`, credentialed URLs, garbage input — all rejected
- [x] Redirect following re-validates each hop (`http://google.com` → `https://www.google.com` worked; private redirect targets blocked)
- [x] Streaming size cap aborts mid-download; content-type gate rejects mismatches; magic-byte sniff (PNG/JPEG/GIF/WebP/BMP/TIFF) correct
- [x] Real Shopify flow: `colourpop.com/products/sparkling-peach-bundle?variant=123` → title "Sparkling Peach" + 8 candidates → first candidate ingested as verified JPEG
- [x] Shopify URL detection handles locale prefixes, `/collections/*/products/*`, trailing slashes, query strings
- [x] og:image fallback on non-Shopify page (vercel.com/blog); JSON-LD priority; both meta attribute orders; relative URL resolution; entity decoding; dedupe; cap 8
- [x] `/api/resolve-url` and `/api/upload` respond 401 unauthenticated (routes compile + auth gate works)

## Needs testing (manual, logged-in browser)

### Activation flow
- [ ] Paste a **direct image URL** (https png/jpg) → preview appears with instant check badge → Continue advances without "Uploading..."
- [ ] Paste a **Shopify product page URL** → candidate thumbnail grid appears → pick one → preview + check badge
- [ ] Paste an **Amazon product page URL** → candidates from Amazon's proprietary markup (landingImage/hiRes) + cleaned title prefill (fixed 2026-06-12: browser UA headers + Amazon-pattern parser)
- [ ] Product name is **prefilled from page title** in step 4 (and never overwrites a name the user already typed)
- [ ] Page with a **single og:image** (e.g. a blog post) → auto-selected, no picker
- [ ] "Use a different link" returns to the link input from the picker
- [ ] Error toasts: invalid link, unreachable site, hotlink-blocked (403) site, page with no images
- [ ] Clear the URL-imported image, then **drop a local file** (blob upload path regression — no crash, upload shimmer works)
- [ ] Smart paste: pasting URL text anywhere on step 1 triggers the fetch; pasting a clipboard **screenshot** still works as before
- [ ] Mobile (≤500px): affordance, input row, and candidate grid usable

### Studio slots (each: VideoImageUploader frames + refs, ImageRemixForm, VideoLipSyncForm avatar)
- [ ] "or paste a link" affordance opens inline input; Enter and Add both submit; invalid URL shows inline error
- [ ] Smart paste of URL text fills the slot (image clipboard items still take priority)
- [ ] "Fetching link..." spinner state shows while resolving
- [ ] **Oversize remote image** rejected with size message (per-model cap on video create)
- [ ] Imported asset appears in the **uploads panel** (`visible=true` in uploads table)
- [ ] **Job submission** succeeds using an imported URL (frames, refs, remix source, lip-sync avatar)
- [ ] Paste interplay: URL paste while focused in the **prompt textarea** types into the textarea, does NOT trigger import
- [ ] Frames mode: with frame 1 filled, pasted URL lands in frame 2

### Regressions
- [ ] **Piped-asset flow**: submit a job using an actor image + TTS audio (exercises `/api/upload` `source_url`) — still works, rows still `visible=false`
- [ ] Local file uploads everywhere unchanged (UploadZone drag/browse/paste)

### Production-only checks (after deploy)
- [ ] SSRF blocking active in prod (dev skips private-IP checks): `http://10.0.0.1/x.png` style URL → "That link can't be reached"
- [ ] **Amazon from Vercel IPs**: Amazon bot-blocks datacenter IPs — works from residential dev IPs, best-effort in prod. If blocked, the bot-wall detector should show "That site blocked automated access — try pasting the image address instead" (not a generic error)
- [ ] Piped assets still ingest in prod (vendor URLs are public hosts — should be unaffected)
- [ ] `/api/resolve-url` stays within function duration limits on slow sites (15s fetch timeout per call)

## Site support notes

- `safeFetch` sends browser-like headers (Chrome UA, Accept-Language) — required by Amazon (omits content-type for UA-less requests) and other UA-gating sites.
- Image extraction sources, in priority order: Shopify `.json` → JSON-LD Product → og:image → twitter:image → Amazon markup (`data-old-hires`, `data-a-dynamic-image`, `hiRes` gallery JSON).
- Sites with none of these will return "No product images found at that link" — file upload is always the fallback.

## Known residual risks

- **DNS-rebinding TOCTOU**: DNS is resolved for validation, then `fetch` resolves again. Documented; follow-up if needed: undici Agent that pins the resolved IP.
- **Regex HTML parsing** may miss exotic markup; covered both attribute orders/quote styles. If real pages fail, swap `parseHtmlForImages` internals for cheerio (route contract unchanged).
- **Hotlinked picker thumbnails** may not render on referer-blocking sites — broken tiles are hidden via `onError`; user falls back to file upload.

# WEB-04-B — Roads of Times canonical URLs, crawl and index coverage

**Date:** 2026-12-26  
**Site:** https://www.roadsoftimes.com/  
**Repo:** `stellar-attractor/roadsoftimes`  
**Scope:** Roads only. No Blogger upload, no indexing request, no `site/` or media changes.

Sample before-state was taken from live Blogger HTML on 2026-12-26. After-state for the candidate theme is source-level only until the owner uploads the XML.

## Intended exclusions (do not treat as bugs)

| URL / pattern | Observation | Classification |
|---|---|---|
| `/?m=1`, `/2026/06/blog-post.html?m=1`, `/p/museums.html?m=1`, `/p/blog-page.html?m=1`, label/archive `?m=1` | HTTP 200; canonical is the clean URL without `?m=1` | Intended Blogger mobile alternate |
| `/search/label/Германия` | Self-canonical | Intended Blogger label URL |
| `/2026/11/` | Self-canonical | Intended Blogger archive URL |
| `/2026_11_01_archive.html` | Canonical `https://www.roadsoftimes.com/2026/11/` | Intended Blogger archive alternate |
| `/search?q=музей` | Self-canonical; `robots.txt` Disallow `/search` | Intended Blogger search exclusion |
| `/sitemap.xml`, `/sitemap-pages.xml` | `application/atom+xml`; `X-Robots-Tag: noindex`; 40 posts + 10 pages | Intended Blogger sitemap |
| `/robots.txt` | `Disallow: /search`, `/share-widget`; Sitemap line present | Intended Blogger robots |
| Posts/pages with empty Search Description | Blogger omits `<meta name="description">` | Intended Blogger behaviour when the field is empty |
| `https://roadsoftimes.blogspot.com/` | 301 to `https://www.roadsoftimes.com/` | Intended host canonicalization |
| `http://www.roadsoftimes.com/`, `https://roadsoftimes.com/` | 301 to `https://www.roadsoftimes.com/` | Intended HTTPS/www redirects |

## True technical issues (theme)

| URL | Before (live 2026-12-26) | Candidate theme after-state |
|---|---|---|
| All sampled HTML pages | `<html dir='ltr'>` with no `lang` | `lang='ru'` on the theme root |
| `/` and `/?m=1` | Duplicate `og:title`, `og:url`, `og:description` (Blogger English + theme Russian) | Theme no longer repeats Blogger OG identity tags |
| `/2026/06/blog-post.html`, `/2026/11/blog-post.html`, `/p/museums.html`, `/p/blog-page.html` | Two `og:title`, two `og:url`, often two `og:image` | Theme no longer repeats those tags |
| Labels, search, archives, static pages | Theme `og:type=article` | `og:type=article` only on `pageType=item`; otherwise `website` |
| `/2026/06/blog-post.html`, `/p/museums.html`, `/p/blog-page.html`, `/p/places.html`, `/p/times.html`, `/p/roads.html` | Empty `twitter:description` because the theme always emitted `blog.metaDescription` | Fallback to the existing theme tagline already used in the XML |
| Same pages | Missing `<meta name="description">` | Theme fallback description from that same existing tagline; no invented post copy |

Canonicals on the sampled clean URLs were already consistent across mobile/desktop. Existing URLs and valid canonical alternates are preserved. No blanket redirects were added.

## Weak discovery / content

| URL | Observation |
|---|---|
| Homepage Search Description | Blogger emits English: “Roads of Times: history through photography…” while the visible site language is Russian. This is a Blogger setting, not a theme string. |
| `/p/places.html`, `/p/times.html`, `/p/roads.html` | English page titles (`Places`, `Times`, `Roads`) and empty Search Description |
| Layout menu links | Several header/footer links still use `https://roadsoftimes.blogspot.com/p/...`; they 301 to the custom domain |
| Homepage / listing H1s | Live pages expose three H1s, including the hidden Header widget title, the visible page/hero title, and the Consent V1 privacy heading. Consent V1 was left unchanged. |

## Unconfirmed

| Item | Why unconfirmed |
|---|---|
| Google Search Console coverage / inspection | Not re-read in this change; no indexing request was made |
| Live after-state of the candidate XML | Theme upload is a separate owner action |
| Whether Blogger will keep emitting native OG tags after upload | Expected from current `all-head-content`; must be smoke-checked after upload |

## Sample URLs checked

- `https://www.roadsoftimes.com/` and `?m=1`
- `https://www.roadsoftimes.com/2026/06/blog-post.html` and `?m=1`
- `https://www.roadsoftimes.com/2026/11/blog-post.html` and `?m=1`
- `https://www.roadsoftimes.com/2026/10/kriebstein-meissen.html`
- `https://www.roadsoftimes.com/p/museums.html`, `/p/blog-page.html`, `/p/places.html`, `/p/times.html`, `/p/roads.html`
- Label, search, `/2026/11/`, `/2026_11_01_archive.html`
- `/robots.txt`, `/sitemap.xml`, `/sitemap-pages.xml`
- Host redirects for blogspot, apex, and HTTP

Internal links on sampled pages resolve to the custom domain or to blogspot URLs that 301 there. Sitemap membership was confirmed for recent posts and the listed static pages.

## Candidate and rollback

- Pre-change Consent V1 XML: `98613999dc5dda34eb4b658158aa2d7486cf0895287faf61705e496e8ec66d49`
- Candidate XML: `f6dd77103af4f0c8f00bf76b153bd1d6db618d39095c1cb4655f193cfa9df7d1`
- Rollback: restore `docs/templates/backups/2026-12-26/roadsoftimes.xml` over `template/roadsoftimes.xml`
- Do not upload from this document. CDN rebuild happens only after a later `main` merge, and that path is unrelated to Blogger theme publication.

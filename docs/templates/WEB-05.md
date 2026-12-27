# WEB-05 — Roads of Times navigation, placeholders and sparse section pages

**Date:** 2026-12-27  
**Site:** https://www.roadsoftimes.com/  
**Repo:** `stellar-attractor/roadsoftimes`  
**Tracking:** https://github.com/IncusLuminis/web/issues/16  
**Scope:** owner-authorized batch items 1, 2 and 4. No Blogger upload, no CDN/media deploy, no AdSense reapply, no `museums.json` edits.

Live Blogger still serves the previously uploaded WEB-04 theme until the owner uploads this candidate. Layout page HTML in Git is not live until the owner pastes it into Blogger Pages/Layout.

## Theme-owned vs Layout-owned

| Change | Git source | Live owner | How it reaches the site |
|---|---|---|---|
| Header nav, path cards, footer links, footer YouTube/YT removal | `template/roadsoftimes.xml` | Theme XML | Owner theme upload |
| Toolbar Blogger icon href/alt | `template/roadsoftimes.xml` HTML11 export and `widgets/header-toolbar.html` | Layout widget HTML11 | Owner Layout paste of HTML11, and/or theme restore depending on Blogger widget persistence |
| Subscribe copy, VK/TG/RSS and YT removal | HTML4 in `template/roadsoftimes.xml` | Theme XML | Owner theme upload. HTML4 `content` is empty and `main` hardcodes the markup, so this is not a separate Layout paste. |
| PageList home href | PageList1 setting in theme XML | Theme/Layout export | Theme upload |
| Section intros, crawlable article links, `Нет фото` | `template/blogger-roads.html`, `blogger-times.html`, `blogger-places.html`, `blogger-museums.html`, `blogger-catalog.html` | Blogger Pages | Owner paste into each Page |
| HUD strip CATALOG URL | `template/blogger-hud-strip.html` | Layout widget | Owner Layout paste |
| Catalog EXHIBIT URL | `template/blogger-catalog.html` | Blogger Pages | Owner paste into Catalog page |

English Blogger page titles (`Roads`, `Times`, `Places`) are Layout/Pages settings. This change does not edit those titles in theme XML.

## What changed

### Item 1 — navigation and placeholders

Visible internal Blogspot page links in header nav, path cards, footer, toolbar home icon, PageList home, HUD CATALOG and catalog EXHIBIT now use `https://www.roadsoftimes.com`. CSS asset URLs on `bp.blogspot.com` are unchanged. Header, homepage path card and footer «Музеи» all point to `/p/museums.html`. The footer «Экспонаты» label archive is unchanged.

Subscribe HTML4 now points VK to `https://vk.com/roadsoftimes`, TG to `https://t.me/roadsoftimes`, and RSS to `https://www.roadsoftimes.com/feeds/posts/default`. The widget text invites readers to follow updates in VK, Telegram and RSS; it no longer promises mail delivery. The YT button is removed. Footer YouTube and YT `href='#'` placeholders are removed. Verified VK and Telegram remain. The commented YouTube toolbar link to `bizbur08` is left commented and unrestored. The toolbar Blogger icon alt/title is `Roads of Times`. HTML4 markup lives in the theme XML `main` includable; the Layout `content` setting is empty.

Hidden GameTown leftovers and HTML13 dropdown `href="#"` toggles are unchanged.

### Item 2 — sparse section pages

Each of `/p/roads.html`, `/p/times.html`, `/p/places.html`, `/p/museums.html` and `/p/catalog.html` keeps its existing JS catalog. Concise Russian context and standard `<a href>` links to already published posts sit above the catalog. Copy uses About-page voice and existing posts. Static introductions do not hard-code catalogue counts or current photo availability, because those facts change as catalogs grow. No routes, objects, museum records, citations, photos or exhibit pages were invented. `landing_url` in JSON was not filled. `museums.json` was not edited.

The English leftover `NO PHOTO` on the roads/times/places/museums catalogs is now `Нет фото`.

Nysa posts listed without a month in the batch notes resolve to the July 2026 URLs in the public sitemap: `/2026/07/blog-post_09.html`, `/2026/07/blog-post_16.html`, `/2026/07/blog-post_08.html`.

## Tests

```bash
python3 build_template.py --check
python3 -m unittest discover -s tests -p 'test_*.py'
```

`tests/test_web05_nav.py` checks:

- no visible internal `https://roadsoftimes.blogspot.com/p/` links in canonical XML nav, footer or path cards
- no footer/subscribe `href='#'`
- no YT placeholder
- Consent V1 and WEB-04-B head behaviour still present
- WEB-05 backup hash `f6dd77103af4f0c8f00bf76b153bd1d6db618d39095c1cb4655f193cfa9df7d1`

## Candidate and rollback

- Pre-change WEB-04-B XML: `f6dd77103af4f0c8f00bf76b153bd1d6db618d39095c1cb4655f193cfa9df7d1`
- Candidate XML: `6bff57e865d547d4f4bc3160ee891b1e08c4b91b53d1ef910bc095dad62e74ac`
- Backup: `docs/templates/backups/2026-12-27/roadsoftimes.xml`
- Rollback: restore that backup over `template/roadsoftimes.xml`, then re-run the check commands above
- Live theme rollback remains a separate Blogger restore of the matching backup. That restore also rolls back HTML4 subscribe, because its markup is theme-owned. Layout pages and Layout-owned widgets need a separate paste of the previous HTML.

## Limitations and owner follow-up

- Git merge does not publish Blogger. Owner theme upload is required for XML-owned nav, path cards, footer and HTML4 subscribe. Owner paste is required for the five Pages and Layout-owned HTML11 / HUD widgets.
- Provenance/citations, Blogger upload and AdSense resubmission stay with the owner (batch items 3 and 5).
- English page titles Roads/Times/Places remain a Blogger Pages setting.
- Catalog JSON, including empty `landing_url` values, stays media/CDN-owned.
- XML checks are not a live Blogger smoke test.

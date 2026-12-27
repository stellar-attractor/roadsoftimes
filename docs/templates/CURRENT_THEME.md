# Current Roads of Times Blogger theme

**Recorded:** 2026-12-24  
**Canonical site:** https://www.roadsoftimes.com/  
**Blog ID:** `7149217884973224797`  
**Production host:** Blogger. Theme publication is a manual restore/upload. A Git push does not change `www.roadsoftimes.com`.

## Current repository theme

**Recorded:** 2026-12-27 after the issue 23 Blogger-notice candidate. Live Blogger still serves the previously uploaded theme until a separate owner restore/upload.

| File | Role | SHA-256 |
|---|---|---|
| `template/roadsoftimes.xml` | Canonical repository copy and documented Blogger upload candidate | `307ba5fa84feda238fec61806969f64b25a98e86d6e4ee7fd16413c911d50fe6` |
| `docs/templates/backups/2026-12-27-issue23/roadsoftimes.xml` | WEB-05 canonical XML immediately before issue 23 | `6bff57e865d547d4f4bc3160ee891b1e08c4b91b53d1ef910bc095dad62e74ac` |
| `docs/templates/backups/2026-12-27/roadsoftimes.xml` | WEB-04-B canonical XML immediately before WEB-05 | `f6dd77103af4f0c8f00bf76b153bd1d6db618d39095c1cb4655f193cfa9df7d1` |
| `docs/templates/backups/2026-12-26/roadsoftimes.xml` | Consent V1 canonical XML immediately before WEB-04-B | `98613999dc5dda34eb4b658158aa2d7486cf0895287faf61705e496e8ec66d49` |
| `docs/templates/backups/2026-12-24/theme-7149217884973224797.xml` | Owner-supplied live export from 2026-12-24, before Consent V1 | `d415b0f657a693190335bc6f3feece77aec10cfeb71fa0bb07d29a98fcaac553` |

The previous generated template is preserved at `docs/templates/backups/2026-08-03/roadsoftimes.xml`.

The 2026-12-24 checksum in earlier copies of this note was stale after Consent V1 landed on `main` (`98613999dc5dda34eb4b658158aa2d7486cf0895287faf61705e496e8ec66d49`). WEB-04-B and WEB-05 do not upload the theme.

### Rollback

1. Restore `template/roadsoftimes.xml` from `docs/templates/backups/2026-12-27-issue23/roadsoftimes.xml` to undo issue 23 and keep WEB-05 plus Consent V1.
2. Restore `template/roadsoftimes.xml` from `docs/templates/backups/2026-12-27/roadsoftimes.xml` to undo WEB-05 and keep WEB-04-B plus Consent V1.
3. Restore from `docs/templates/backups/2026-12-26/roadsoftimes.xml` to undo WEB-04-B and keep Consent V1.
4. Restore from `docs/templates/backups/2026-12-24/theme-7149217884973224797.xml` only if the owner also wants to undo Consent V1.
5. Run `python3 build_template.py --check` and `python3 -m unittest discover -s tests -p 'test_*.py'`.
6. A live rollback is a separate Blogger restore of the matching backup. Git revert alone does not change `www.roadsoftimes.com`. Layout page HTML is restored only by a separate owner paste of the previous Pages/Layout source.

## Why the repository lagged

`stellar-attractor/roadsoftimes` `main` was last pushed on 2026-08-03 (`200b6e0`). Live Blogger continued to change after that date. The public homepage `Last-Modified` observed on 2026-12-24 was 2026-11-06. Theme deploys are manual, so later Layout edits never returned to Git.

## WEB-08-C: safe build (2026-12-25)

The legacy `build_template.py` at commit `9046820` takes the GameTown XML seed, `MENU_ITEMS` from `menu_config.py`, hard-coded CSS/HTML/JS and image URLs. In an isolated copy it wrote 196,100 bytes (SHA-256 `323e7c705a8cad1803ef2f4acc3a1f1033de3bbc52f1f78f1b4cd3b6f7de19fa`) over the 220,356-byte live baseline, before trying to invoke xmllint (unavailable in the test environment). Both XML files parse with Python ElementTree, but the generated result is not the live theme.

| Feature | Legacy isolated output | Live export |
|---|---|---|
| Blogger widget settings | 0 | 57 |
| HTML13 menu, HTML4 subscribe, HTML6 quote | Missing | Present |
| Media runtime | Missing | `https://cdn.roadsoftimes.com/js/media-runtime.js?v=mp1` |
| Localized header/blog titles and current Layout configuration | August shells | Live values |

**Source ownership decision:** the complete tracked `template/roadsoftimes.xml` (including exported Layout settings) is the authoritative editable source. Reconstructing the December Layout state from August transformations is not reproducible; duplicating the live XML as a separate base would introduce another source of truth. The historical generator remains accessible in Git history at `9046820`; GameTown and menu_config.py remain historical/reference inputs only. HTML13, HTML4, HTML6 and other exported widget settings are preserved verbatim. HTML13 menu content is owned by Blogger Layout and its tracked export; do not overwrite it with the older menu configuration. This build is a validating packager, not a reconstruction from GameTown.

Run from the repo (or invoke script by absolute path):

```bash
python3 build_template.py --check
python3 build_template.py
python3 -m unittest discover -s tests -p 'test_*.py'
sha256sum template/roadsoftimes.xml preview/roadsoftimes.xml
```

The build checks well-formed XML, XHTML root, unique Blogger widget IDs, required Layout widgets and media-runtime integration. It atomically writes only the ignored `preview/roadsoftimes.xml`, preserving source and dated backups, and never deploys. With no source edits, output exactly equals the current canonical XML bytes and SHA-256 above. Intentional later edits (including consent integration) are made to the canonical XML, reviewed, then validated/packaged. A new approved export replaces the canonical source only through a separate reviewed change. Do not use the historical generator on the current theme.

**Limit:** XML validation and byte parity are not proof of Blogger rendering or runtime network behaviour; publishing a changed theme remains separately approved with a fresh live export/backup and representative-page smoke checks.

## Related publish paths

These are separate from the Blogger theme:

- `cdn.roadsoftimes.com` is published automatically from `site/` when `main` changes, through Cloudflare Pages Git integration.
- `media.roadsoftimes.com` is a manual Wrangler upload via `./deploy.sh`.

The December alignment commit and subsequent safe-build change do not upload the theme or change `site/` or media files. WEB-05 likewise leaves `site/`, media files, `museums.json`, `deploy.sh` and CDN assets unchanged.

## Scaffold exclusion

Private `IncusLuminis/roadsofttimes-site` is not the deployment source for this site.

# Current Roads of Times Blogger theme

**Recorded:** 2026-12-24  
**Canonical site:** https://www.roadsoftimes.com/  
**Blog ID:** `7149217884973224797`  
**Production host:** Blogger. Theme publication is a manual restore/upload. A Git push does not change `www.roadsoftimes.com`.

## Current production baseline

The current live theme is the owner-supplied Blogger backup exported on 2026-12-24:

| File | Role | SHA-256 |
|---|---|---|
| `template/roadsoftimes.xml` | Canonical repository copy of the live theme and the documented Blogger upload file | `d415b0f657a693190335bc6f3feece77aec10cfeb71fa0bb07d29a98fcaac553` |
| `docs/templates/backups/2026-12-24/theme-7149217884973224797.xml` | Byte-identical dated backup of that export | `d415b0f657a693190335bc6f3feece77aec10cfeb71fa0bb07d29a98fcaac553` |

The previous generated template is preserved at `docs/templates/backups/2026-08-03/roadsoftimes.xml`.

## Why the repository lagged

`stellar-attractor/roadsoftimes` `main` was last pushed on 2026-08-03 (`200b6e0`). Live Blogger continued to change after that date. The public homepage `Last-Modified` observed on 2026-12-24 was 2026-11-06. Theme deploys are manual, so later Layout edits never returned to Git.

The August generated XML stores widget shells. The live export contains the current Layout state, including widgets `HTML4`, `HTML6` and `HTML13`, and the script `https://cdn.roadsoftimes.com/js/media-runtime.js?v=mp1`.

`build_template.py` still generates the August-style template. Do not run it and upload the result over production until the generator is updated to reproduce the live export.

## Related publish paths

These are separate from the Blogger theme:

- `cdn.roadsoftimes.com` is published automatically from `site/` when `main` changes, through Cloudflare Pages Git integration.
- `media.roadsoftimes.com` is a manual Wrangler upload via `./deploy.sh`.

This alignment commit changes only the Blogger theme baseline and its documentation. It does not upload the theme, and it does not change `site/` or media files.

## Scaffold exclusion

Private `IncusLuminis/roadsofttimes-site` is not the deployment source for this site.

# Consent V1 vendor snapshot

Source repository: `IncusLuminis/web`  
Source branch: `integration/consent-v1`  
Source commit: `576b13c510f992c174bb5f3820e64294c8013bdf`

| File | SHA-256 |
|---|---|
| `consent/vendor/consent-core.js` | `7a9ceb6fb0f9146ab451002b6129d0a68bc95eb6113a44ecb6756d37df19d272` |
| `consent/vendor/preferences-store.js` | `582467c6c5198af42d2d69541f55a5615998f918fcecaf0a1cf396b1debf7e4e` |
| `consent/vendor/consent-ui.js` | `c1ddb3634d70abfb216fb8753959c6f8ad0f01b8504d64f1f344dc856d28bfae` |
| `consent/vendor/consent-ui.css` | `7775f5e866ab8acd0fd502473f25c5747f3715b5eb288a9970da76d4ce80a621` |
| `consent/vendor/roadsoftimes.json` | `0ad5118bba8cb55d9c25d6a5125e148c7ef36c1fa90834f4b1b25901f07264a9` |

The Blogger theme cannot fetch this private coordination repository at runtime. Shared core, store, UI, and CSS files are copied unchanged and inlined into `template/roadsoftimes.xml`. The Roads site manifest is a site-specific availability document: preferences remain available; media is unavailable because Roads has no separately controlled media embeds. The upload candidate is the packaged preview XML, not a CDN asset.

## Request classification

- Blogger HTML/CSS, first-party theme scripts, Google Fonts currently used by the live theme, `cdn.roadsoftimes.com` museum runtime, and Blogger comment editors are treated as necessary to render the current site.
- Optional persistence is limited to `rot-view` (`cards` / `feed`) and `rot-sidebar-tab` (`sidebartab2` / `sidebartab3`). Consent V1 stores them in the owned envelope `rot-ui-settings` only after an explicit preferences grant.
- Native Blogger YouTube embeds stay in published post HTML. Consent V1 does not intercept those players and does not claim that Accept/Reject blocks their initial requests. Ordinary outbound links stay available.
- Analytics, ads, observer-location memory, and site-controlled media are unavailable in the Roads manifest.
- Cloudflare Web Analytics / RUM remains a separate hosting concern (`IncusLuminis/web#7`) and is not changed here.

## Owner-approved wording

The Russian Privacy Notice wording, including `incusluminis@gmail.com`, was approved by the owner on 2026-12-25 for this working publication candidate. That approval records the accepted text. It is not a certification of GDPR or ePrivacy compliance. Residual native-media privacy risk remains explicit: Blogger-generated YouTube players can request YouTube as the page renders.

## Release blockers

- A merge to `main` rebuilds `cdn.roadsoftimes.com`. Blogger theme upload is manual. This branch must not be merged to `main` or uploaded without separate owner approval.
- web#7 remains the separate RUM coordination item.

## Rollback

Restore the 2026-12-24 live theme backup `docs/templates/backups/2026-12-24/theme-7149217884973224797.xml` (SHA-256 `d415b0f657a693190335bc6f3feece77aec10cfeb71fa0bb07d29a98fcaac553`) by manual Blogger upload. Do not use `main` as a Blogger rollback path.

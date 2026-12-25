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
| `consent/vendor/roadsoftimes.json` | `8f21eed6a490a1b57e8c545e12b7ae43cd6ff557406acc43bdda67c86b675658` |

The Blogger theme cannot fetch this private coordination repository at runtime. Vendor files are copied unchanged and inlined into `template/roadsoftimes.xml`. The upload candidate is the packaged preview XML, not a CDN asset.

## Request classification

- Blogger HTML/CSS, first-party theme scripts, Google Fonts currently used by the live theme, `cdn.roadsoftimes.com` museum runtime, and Blogger comment editors are treated as necessary to render the current site.
- Optional persistence is limited to `rot-view` (`cards` / `feed`) and `rot-sidebar-tab` (`sidebartab2` / `sidebartab3`). Consent V1 stores them in the owned envelope `rot-ui-settings` only after an explicit preferences grant.
- Optional media is YouTube only. Ordinary outbound links stay available.
- Analytics, ads, and observer-location memory are unavailable in the Roads manifest.
- Cloudflare Web Analytics / RUM remains a separate hosting concern (`IncusLuminis/web#7`) and is not changed here.

## Release blockers

- Privacy Notice draft is staged for owner review. Project wording, contact, and exact notice text are not approved. The draft is not a legally approved notice.
- Live homepage and `/2026/11/blog-post.html` include a YouTube iframe in Blogger post HTML (`data:post.body`). The homepage also inserts full post bodies into a hidden summary node. Blogger emits those iframes before theme JavaScript can run, so a later placeholder replacement is not pre-request consent. This remains a release blocker.
- A merge to `main` rebuilds `cdn.roadsoftimes.com`. Blogger theme upload is manual. This branch must not be merged to `main` or uploaded without separate owner approval.

## Rollback

Restore the 2026-12-24 live theme backup `docs/templates/backups/2026-12-24/theme-7149217884973224797.xml` (SHA-256 `d415b0f657a693190335bc6f3feece77aec10cfeb71fa0bb07d29a98fcaac553`) by manual Blogger upload. Do not use `main` as a Blogger rollback path.

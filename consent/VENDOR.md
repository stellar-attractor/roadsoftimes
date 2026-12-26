# Consent V1 vendor snapshot

Source repository: `IncusLuminis/web`  
Source branch: `analytics/web7-rum-core`  
Source commit: `ae19fbcba00b1979adf6e885198335166a4ef88b`  
Shared core candidate: [web#14](https://github.com/IncusLuminis/web/pull/14)

| File | SHA-256 |
|---|---|
| `consent/vendor/consent-core.js` | `b68f9c70a7b184061536e3b36d02b67486d9ef470f6e6ed1d4f4ceddb601b5d1` |
| `consent/vendor/preferences-store.js` | `582467c6c5198af42d2d69541f55a5615998f918fcecaf0a1cf396b1debf7e4e` |
| `consent/vendor/consent-ui.js` | `c1ddb3634d70abfb216fb8753959c6f8ad0f01b8504d64f1f344dc856d28bfae` |
| `consent/vendor/consent-ui.css` | `7775f5e866ab8acd0fd502473f25c5747f3715b5eb288a9970da76d4ce80a621` |
| `consent/vendor/roadsoftimes.json` | `53053ea2670fe5250ab0fe3f5b84af85a3cdaeb7819c1f32db05418264a22174` |

The Blogger theme cannot fetch this private coordination repository at runtime. Shared core, store, UI, and CSS files are copied unchanged and inlined into `template/roadsoftimes.xml`. The Roads site manifest is a site-specific availability document: preferences remain available; media is unavailable because Roads has no separately controlled media embeds. The upload candidate is the packaged preview XML, not a CDN asset.

## Request classification

- Blogger HTML/CSS, first-party theme scripts, Google Fonts currently used by the live theme, `cdn.roadsoftimes.com` museum runtime, and Blogger comment editors are treated as necessary to render the current site.
- Optional persistence is limited to `rot-view` (`cards` / `feed`) and `rot-sidebar-tab` (`sidebartab2` / `sidebartab3`). Consent V1 stores them in the owned envelope `rot-ui-settings` only after an explicit preferences grant.
- Native Blogger YouTube embeds stay in published post HTML. Consent V1 does not intercept those players and does not claim that Accept/Reject blocks their initial requests. Ordinary outbound links stay available.
- Analytics is available only for the explicit `google-analytics4` provider after a new policy decision. Ads, observer-location memory, and site-controlled media remain unavailable.
- Cloudflare Web Analytics / RUM is not presented as a working Roads counter.

## Owner-approved wording

The Russian Privacy Notice wording, including `incusluminis@gmail.com`, was approved by the owner on 2026-12-25 for this working publication candidate. That approval records the accepted text. It is not a certification of GDPR or ePrivacy compliance. Residual native-media privacy risk remains explicit: Blogger-generated YouTube players can request YouTube as the page renders.

## Release blockers

- A merge to `main` rebuilds `cdn.roadsoftimes.com`. Blogger theme upload is manual. This branch must not be merged to `main` or uploaded without separate owner approval.
- GA4 collection starts only after a reviewed theme upload and a live Network + GA4 Realtime check. Do not claim collection before that.

## Rollback

Restore the 2026-12-24 live theme backup `docs/templates/backups/2026-12-24/theme-7149217884973224797.xml` (SHA-256 `d415b0f657a693190335bc6f3feece77aec10cfeb71fa0bb07d29a98fcaac553`) by manual Blogger upload. Do not use `main` as a Blogger rollback path.

# Issue 23 — Roads duplicate consent banners

**Date:** 2026-12-27  
**Site:** https://www.roadsoftimes.com/  
**Repo:** `stellar-attractor/roadsoftimes`  
**Tracking:** https://github.com/IncusLuminis/web/issues/23

This candidate is not live until a separate owner Blogger upload. Git merge does not publish the theme. No AdSense reapplication, no global Privacy & messaging change, and no production cabinet change is included.

## What this candidate changes

- Dated rollback backup: `docs/templates/backups/2026-12-27-issue23/roadsoftimes.xml` (SHA-256 `6bff57e865d547d4f4bc3160ee891b1e08c4b91b53d1ef910bc095dad62e74ac`).
- Official Blogger notice disable: `cookieChoices = {};` in the theme head, after the Privacy Notice covers Blogger/Google cookies, security and technical data.
- Consent V1 remains the automatic analytics/preferences dialog. Footer settings and the Privacy Notice stay available.
- Privacy Notice now describes current AdSense script loading. It does not claim that ads are already paused.

## Ad pause is an owner cabinet step

Production Roads still loads `adsbygoogle.js` from Blogger/AdSense. The canonical theme has no AdSense widgets and `showInlineAds` is already false. Inline `.adsbygoogle` hiding in the post grid is existing CSS and is not an ad pause.

The theme cannot stop Blogger from injecting the platform ad script without a fragile interceptor. Ownership metas and `ads.txt` must stay. Therefore this PR does **not** pause ad delivery.

Owner step, if the pause is approved:

1. In Blogger Earnings / AdSense, disable ad serving for `roadsoftimes.com` only.
2. Keep the site in AdSense, keep `ads.txt`, and do not resubmit.
3. After the theme upload, confirm a fresh visit loads neither `adsbygoogle.js` nor an advertising iframe, and that only Consent V1 appears automatically.

Until that cabinet pause, a fresh EU visit may still show the Google fallback message from `adsbygoogle.js` together with Consent V1.

## Publication

1. Review this PR head and the candidate XML SHA-256.
2. Owner uploads the candidate theme to Blogger.
3. Owner optionally pauses Roads ads in the cabinet.
4. Fresh-profile smoke: one automatic dialog after the pause, GA4 only after analytics grant, settings remain reachable.

## Rollback

Restore `docs/templates/backups/2026-12-27-issue23/roadsoftimes.xml` in Git and, if the candidate was uploaded, restore that same XML in Blogger.

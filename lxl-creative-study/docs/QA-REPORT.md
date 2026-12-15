# QA Report

## Automated / REA checks
- REA `list_browser_targets` — Chrome/159 reachable (Evidence ev_4ff40e7c…).
- REA `capture_browser_scenario` on the live reference homepage — completed,
  origin https://www.lxlcreative.co.uk (Evidence ev_5507b9ea…).
- REA `capture_browser_scenario` on local build `http://localhost:4173/#/work`
  — completed, page loaded (Evidence ev_6261308f…).
- `node check.mjs`: 21 projects, 8 services, 7 studios campaigns;
  filter counts — All 21, Key Art 11, Social Campaigns 9, Unit 10, EPK 8,
  Editorial 8, Activations 5, International 7; unique slugs ✓; app.js parses ✓.
- HTTP checks: `/`, `css/style.css`, `js/data.js`, `js/app.js` all 200.

## Manual checks still recommended (please eyeball)
- Visual polish at 1440×900 / 390×844 (REA scenario capture did not retain
  screenshots/DOM in summary mode, so pixel comparison vs the live site is
  **not** claimed). Open http://localhost:4173/ and compare side-by-side
  with https://www.lxlcreative.co.uk/ at matching sizes.
- Drag feel (momentum), touch drag on a phone, filter transitions,
  copy-email feedback, and mobile menu.

## Known limitations
- Video blocks are honest placeholders (no media files by design).
- Exact reference easing/duration values unmeasured (see report unknowns).
- Fonts are substitutes (Archivo/Caveat) for the proprietary Owners Wide/Scribo.

# Current visual direction — December 12, 2026

Sabin explicitly selected the later dark login page with a photograph. This supersedes the light public-page redesign described below.

- Restored the original login/signup photographic layouts from repository HEAD, retaining authentication behavior and adding accessible errors/autocomplete.
- Restored the original teal/sky SVG brand and generated matching favicon/Apple icon assets from it.
- Simplified the homepage while retaining the dark photographic identity: one introduction, account/sample actions, and three short feature descriptions.
- Kept the five visible dashboard destinations and highlighted Finances when viewing deadline planning.
- Placed financial editors inside the relevant record section, focused the name field on opening, and collapsed optional work/rest/cash limits.
- Receipt downloads include the current revision and stale status, matching the warning displayed in the interface.

The production build, 32 unit/component tests and eight browser regression flows passed after this restoration. The final authenticated action-comparison, stale receipt download and mobile layout checks also passed; details are recorded in RELEASE_CHECKLIST.md.

---

## Superseded December 11 restoration

# Theme restoration and simpler navigation

Date: 2026-12-11.

Sabin confirmed `/Users/god/Documents/ChatGPT/iRoutine` as the main checkout. The empty `iRoutine 2` folder and the separate running `/Users/god/Documents/iRoutine` copy were not modified.

## Comparison

Local HEAD and fetched `origin/main` were both `e96e1feb20141396db17f93d1c7a29064b7343d1`. There were no newer remote commits. The existing uncommitted M0A ownership, migration, CI and planning changes remain intact.

The initial commit (`613dc26`) used a light background with indigo/purple accents. The later UI (`3c434c7` and subsequent updates) added the dark photographic public pages, larger headers and many simultaneous dashboard panels. The homepage still existed; the dashboard logo linked only to the dashboard, making the public homepage harder to return to.

## Changes

- Rebuilt the homepage around a short product explanation, account/sample actions and an explicitly labeled sample preview. Removed external hero photography and developer-facing onboarding copy.
- Restored light surfaces and indigo accents, retaining semantic colors for energy, interruption and activity categories. Existing `sky` utilities use the indigo scale centrally through Tailwind.
- Simplified login/signup presentation using a shared auth shell. Preserved submission behavior and password visibility controls; added autocomplete, status semantics and a home link.
- Added a shared brand mark, SVG icon, 32-pixel PNG-backed ICO favicon and 180-pixel Apple icon.
- Added a home link from the workspace, five visible navigation destinations on mobile, active-page semantics and an explicit sample exit. Sample exit does not call real-account sign-out.
- Reduced page-header decoration and shortened finance, planner, insights and settings labels. Removed repetitive instructions above the daily data.
- Made the daily timeline scrollable and keyboard-focusable, and kept mobile summary cards in two columns. Interruption logging, progress summaries and reflection remain available through labeled expandable sections.
- Grouped detailed insight charts and beta/reporting tools into expandable sections. The functionality remains available.
- Added keyboard focus styling, a skip-to-content link and reduced-motion support.
- Corrected pale text and oversized shadows in the legacy insights cards; removed nonfunctional `href="#"` tip links and tightened narrow-screen metric labels.

## Bug found during browser verification

Settings rendered `Intl.supportedValuesOf('timeZone')` on both server and browser. The two ICU databases differed (`America/Creston` versus `America/Coyhaique` at one position), causing hydration errors and a full-page rerender that could close an already opened section. Settings now renders a consistent loading state until the client profile loads, and includes UTC and the saved timezone in the options. The browser regression checks expansion, feedback and absence of page errors. Profile labels are now associated with their controls.

## Verification

- Frontend unit tests: 19 passed.
- Eight browser flows verified across the full suite and targeted reruns. The final targeted settings/mobile run passed both cases after the hydration fix.
- Independent TypeScript check, lint and whitespace checks passed.
- Production build passed with 15 generated static pages/assets. Existing Webpack cache and Browserslist-data warnings remain nonfatal.
- Production preview smoke checks passed on port 3100: homepage and all three icon formats returned HTTP 200; sample navigation, insights and settings worked without page errors; the 320-pixel dashboard had no document overflow.
- Desktop and mobile screenshots were inspected; measured homepage/dashboard/login document overflow was absent at 390 pixels. The navigation test also checks the homepage at 320 pixels.
- Screenshot artifacts are local under `test-results/theme-refresh/` (ignored by Git).

Authentication submissions against a live Supabase project were not exercised. This visual change does not require another database migration. The earlier M0A deployment requirements and remaining M0B correctness/dependency backlog still apply. No commit, push or cloud deployment was performed.

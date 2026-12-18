# Xpert Autorentals verification

These checks used the local Node application on Linux with synthetic enquiry data. No sample customer content, third-party tracking or live provider credentials were used.

## Results

| Area | Scope | Result |
| --- | --- | --- |
| Production build | Vite 7, Node 20.20.2, client and server TypeScript | Passed |
| Browser journeys | Chromium 160, Firefox 162, WebKit 27.2 via Playwright | Passed on all three engines |
| Responsive layouts | All 15 static pages at 320, 390, 768, 1024, 1280 and 1440 CSS pixels; additional visual checks on wide and short screens | No horizontal page overflow detected |
| Navigation and search | Sticky header, service links, mobile menu, hero controls, service preselection, FAQ filtering, no-results reset, Enter/Space toggle, back to top, 404 | Passed |
| 3D and motion | Chromium WebGL pointer response, swipe between scenes using touch emulation, live reduced-motion changes, still image with WebGL disabled | Passed. The headless Firefox environment used the static fallback. |
| Forms | Four-step vehicle enquiry, callback, contact, invalid inputs, future date, back navigation, privacy checkbox, simulated server failure followed by successful retry | Passed. Each browser run verified three receipts in a temporary private server inbox. |
| API | Required/conditional data, validation, spam field, size limit, repeat request, rate limit, private file permissions, simulated CRM rejection and acceptance | Passed; three Node tests |
| Django role and blog APIs | Database-backed role authorization, backend account provisioning/password setup, published/draft blog access; 8 tests on in-memory SQLite | Passed. Live Supabase account provisioning was not attempted. |
| Accessibility | 18 Chromium axe checks covering each route and each enquiry step; manual keyboard checks on skip link, mobile menu, questions, dialog and focus return | No automated violations reported. This is not a WCAG certification. |
| Metadata | XML sitemap entries, unique page titles, descriptions, canonical links, single H1, internal targets, 404 status, staging noindex | Passed |
| Handover | Offline JSON import, headline editing, adding and exporting an FAQ; logo archive integrity and transparent PNG alpha channels | Passed |

## Repeat the checks

Run `npm ci` and `npm run build`. Install the Playwright engines and their OS dependencies with `npx playwright install --with-deps chromium firefox webkit` if needed. Run these commands from the project root:

- `npx tsc --noEmit`
- `npx tsc --noEmit --target ES2022 --module ESNext --moduleResolution Bundler --esModuleInterop --skipLibCheck --strict --types node server/*.ts`
- `node --import tsx --test qa/enquiries.test.mjs`
- `node qa/browser.mjs chromium`
- `node qa/browser.mjs firefox`
- `node qa/browser.mjs webkit`

The browser scripts launch isolated local production servers on ports 3700-3702, force private test inboxes, and remove the test records afterwards. The checks expect the supplied navigation labels, copy and unpublished phone state. After intentional content changes, update the corresponding test expectations. For visual inspection, run `npm run dev` and then `node qa/capture.mjs 1440x900 390x844`. Set `FULL=1` to capture full pages.

## Review files

`previews/` contains desktop and mobile first screens and the alternative hero scenes. `layouts/` contains full desktop, mobile and tablet homepages, plus the services and contact pages. `enquiry/` shows the four mobile enquiry steps. These are review captures, not client sign-off.

## Outstanding before launch

Physical iOS and Android testing, assistive-technology testing, live provider receipt, real telephone/WhatsApp/contact links, permissioned reviews, legal and service sign-off, hosting, domain, TLS, retention and production monitoring remain outside the local checks. Verify those on the chosen infrastructure before accepting customer data. SMTP and a real CRM were not contacted.
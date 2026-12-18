# Xpert Autorentals

Responsive React, TypeScript, Tailwind and Vite site for vehicle replacement and accident support. The 15 sitemap routes include home, about, the services directory, five service pages, FAQs, contact, the blog listing, and four information and legal pages. A small Node server handles the enquiry inbox, route metadata and sitemap. No analytics or advertising integrations are enabled.

## Run locally

Use Node 20.19+ or a current Node LTS supported by Vite, and npm. From the project directory:

1. `npm ci` installs the locked dependencies.
2. `npm run dev` starts the local site, including `/api/enquiries`. `vite.config.mjs` extends the supplied preset with the Node handlers for development and preview.
3. `npm run build` produces the web assets in `dist/`.
4. `npm start` runs `server.js` with the production build at `http://127.0.0.1:3000` by default. Restart it after rebuilding or changing server settings.

Use synthetic information only in testing. The forms actually submit. Without a nominated delivery channel, the server stores each accepted request as a JSON file in the private inbox described below.

## Edit the site

1. Open `handover/content-editor.html` directly in a browser from the project folder. It works offline and has no remote account or public write endpoint.
2. Choose `src/content/website.json`. Edit the contact details, homepage copy, page photography, benefits, steps, FAQs or permissioned reviews. Empty contact fields and the empty reviews list stay hidden. The phone field enables click-to-call; the contact page retains a callback option.
3. Download the revised `website.json`, keep a backup, then replace `src/content/website.json` with the downloaded file. Check the first screen on a phone and a desktop, particularly after editing headline lengths. Verify that contact links work and that only approved details appear.
4. Rebuild and restart the server to publish marketing-site content. Blog articles are managed separately in the authenticated staff portal; publishing other site content does not require a public admin login or CMS subscription.

The editable JSON is public website content, **not** the enquiry inbox. Never add logins, customer records or delivery credentials. Service descriptions are in `src/content/services.ts`, legal drafts in `src/content/legal.ts`, navigation in `src/content/site.ts` and search descriptions in `src/content/metadata.ts`. Page layouts are in `src/components/`. The form consent text is in `src/components/EnquiryForm.tsx`.

## Enquiry delivery

The guided enquiry, callback and contact form post to `/api/enquiries` on the same origin. The client and server share validation in `shared/enquiries.ts`. Only the selected contact channel is mandatory on step four. The server rejects invalid data, bot-field submissions and oversized bodies. It rate-limits attempts and reuses the receipt for identical requests for ten minutes on the same process. A successful response includes an `XR-` reference; errors retain the user's form for retry.

Configure the Node host with server-side environment variables. For local production testing, copy `.env.example` to `.env` and keep it private. `npm start` loads that file. Vite development uses variables exported to its process. Do not use a `VITE_` prefix for delivery settings.

- **Private inbox** (`ENQUIRY_DELIVERY=inbox`): by default the OS account running the server can read `~/.xpert-autorentals/inbox/<reference>.json`. Set `ENQUIRY_INBOX` to change the location. Keep it outside the project, on private, persistent storage with restricted access. This mode does not send email. The inbox is not a public route. There is no automatic deletion; assign an owner and set an approved retention and deletion procedure before accepting real enquiries.
- **Email** (`ENQUIRY_DELIVERY=smtp`): supply `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` and `ENQUIRY_TO`. Use a verified sender and nominated recipient. Port 465 uses implicit TLS; other ports require STARTTLS. The receipt follows SMTP acceptance, not guaranteed inbox placement.
- **CRM** (`ENQUIRY_DELIVERY=webhook`): set `ENQUIRY_WEBHOOK_URL` to a permitted HTTPS endpoint and `ENQUIRY_WEBHOOK_TOKEN` to its server-only bearer token. Map the fields in `server/delivery.ts`: reference, receivedAt, subject, mode, type, accident, fault, date, vehicle, needs, message, name, phone, email, preferred and consent. The receiver must return a 2xx response to acknowledge the JSON POST. Direct integrations with a different CRM schema need an adapter.

Choose one mode. Unavailable or incomplete SMTP or CRM settings do not silently fall back to disk. Run a live acceptance test with the nominated recipient before launch. Production data must not be stored on an ephemeral preview host.

## Django and Supabase lead backend

The new `backend/` application stores enquiry, callback and contact forms in a Django `Lead` model.

1. Create a Python virtual environment and install dependencies:
   - `cd backend`
   - `python -m venv .venv`
   - `.venv\Scripts\activate`
   - `python -m pip install -r requirements.txt`
2. Copy `backend/.env.example` to `backend/.env` and fill the Django, Supabase and PostgreSQL values. Set `SUPABASE_SERVICE_ROLE_KEY` only in this backend environment; it must never be added to frontend `.env` files or sent to the browser. In the active shell, export values or load them with the hosting platform.
3. Run `python manage.py migrate` and `python manage.py createsuperuser` for a break-glass Django account.
4. Run `python manage.py runserver 127.0.0.1:8000`.
5. Set `VITE_API_BASE_URL=http://127.0.0.1:8000` in the root `.env.local`, then run the React app with `npm run dev`. The browser calls Django directly at `http://127.0.0.1:8000/api/`; configure Django CORS with the exact frontend origin.
6. Open `http://127.0.0.1:8000/admin/`. Authorised Supabase users sign in on the custom login page.

Public forms post to `POST /api/enquiries/`. Django validates fields, stores each request with an `XR-` reference, and returns a success or retry state. Leads are viewable and updateable in Django Admin; status choices and private admin notes are included.

For Supabase Auth, set `SUPABASE_ALLOWED_ADMINS` to the exact bootstrap admin email addresses. Admins create staff accounts from the portal; staff profiles and roles are stored in the Django database. Supabase Auth remains the sign-in provider, but accounts are provisioned only through the backend. The backend generates a one-time temporary password, which the admin must share securely; the new user must replace it at first login. Roles are **Admin** (lead, blog and team-user management), **Sales** (view/update leads), or **Blogger** (create, edit and publish blog articles). Account creation and first-login password changes require the server-only `SUPABASE_SERVICE_ROLE_KEY`; role updates and staff lists use the Django database. Use the legacy `service_role` API key from Supabase **Settings → API Keys → View legacy API keys** for this backend implementation, not the Legacy JWT Secret or browser publishable key.

The public insights pages are `/blog` and `/blog/<slug>`. Blog posts are stored in the Django database and are visible publicly only after they are published. Run `python manage.py migrate` after pulling changes to create the blog-post and staff-account tables. Cover images currently use HTTPS URLs; uploads are not configured.

Supabase PostgreSQL should be configured through `DATABASE_URL`. Use the Supabase Session Pooler URI (port 5432) and add `sslmode=require`; replace the password locally and URL-encode special characters such as `@`.

## Launch checklist

- Confirm the trading and legal identity, services, eligibility, charges, claims role, insurance arrangements, areas, opening hours, telephone, email and any approved address and social links. Approve all copy, especially the hire, claims, privacy, retention and consent language. The included wording is for review, not legal sign-off.
- Confirm imagery and logo use. Do not add invented reviews, availability claims, credentials, ratings or response times. The site accepts optional permissioned reviews with manual carousel controls.
- Host the project as a Node service. Run `npm ci`, `npm run build` and `npm start`. Keep the server, shared modules, source content and dependencies alongside the build. A static upload of `dist/` alone will not run form processing.
- Terminate TLS at the hosting platform or reverse proxy, redirect HTTP to the approved HTTPS origin and protect the internal port. Set `HOST` and `PORT` as required. Set `TRUST_PROXY=1` only when a trusted proxy controls the client address header. Use shared rate limiting and deduplication for multi-instance hosting.
- Set `SITE_URL` to the final HTTPS origin only after approval. With it unset the production server sends `X-Robots-Tag: noindex` and disallows indexing. The server generates `/sitemap.xml`, `/robots.txt`, canonical URLs and social metadata. Export `SITE_URL` during build as well if a physical `dist/sitemap.xml` is needed.
- Confirm server access, backups, deletion, privacy disclosures and the chosen delivery destination. Check on real phones before launch. Add analytics only after approval and an appropriate consent mechanism.

## Assets and tests

The editable, outlined vector mark and wordmark, on-light and monochrome variants, transparent PNG exports, social avatar, sharing image and touch icon are in `public/brand/`. The kit is also packaged in `handover/xpert-brand-kit.zip`. The vehicle imagery, service illustrations and lifestyle scenes are generated artwork, not claims about actual inventory, customers or personnel. The photographs shown as part of the brief were not reused. Local font and package notices are in `public/fonts/` and `public/licenses/`.

Original artwork is in `artwork/`, with optimised files in `public/images/`. The saloon, SUV and taxi use an individually matched depth map on a WebGL mesh. Change the matching depth profile and plate coordinates in `artwork/export.py` if replacing these images. With Python, Pillow, NumPy, CairoSVG and the native Cairo library installed, run `python artwork/export.py` from the root to regenerate the web images and brand variants. This step is not needed for normal builds. A still WebP is the fallback for disabled graphics and reduced motion.

Start the design review with `handover/previews/home-desktop.jpg` and `handover/previews/home-mobile.jpg`. See `handover/TESTING.md` for verification and outstanding live checks. The `handover/` and `qa/` folders are not part of the production website.
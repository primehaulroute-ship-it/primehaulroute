# Traacking

Traacking is a static website and operations dashboard deployed on **Cloudflare Pages**. Its backend runs in **Cloudflare Pages Functions** and uses **Firebase Authentication** and **Cloud Firestore**. The browser sends requests to the Functions API; it does not connect directly to Firestore. HTML pages are enhanced by `functions/_middleware.js`, which injects saved site identity and SEO metadata into the server response before the browser receives it. Public images are served as versioned, cacheable image responses rather than large Base64 strings in JSON.

### Server-rendered public branding and image delivery

All HTML page routes pass through `functions/_middleware.js`. Before the HTML is released to the browser, the middleware reads the curated, website-safe fields from `preferences/settings` (the `preferences` collection, document `settings`) and injects the site title and branding directly into the page loader, as well as the description, public contact fields, and versioned image URLs where applicable. The title and `Loading {site branding}…` are therefore present on the first HTML paint rather than waiting for deferred browser JavaScript. Public rendering never reads the `private` collection.

Public website images are served by `/api/public/assets/{assetKey}` as image bytes with versioned URLs and browser HTTP-cache headers. URLs include the Firestore asset update timestamp, so replacing or deleting an image invalidates the URL used by newly rendered pages. Public shipment gallery images are also served as individual versioned image responses (`/api/public/shipment-images/{shipmentId}/{imageId}`), rather than being embedded as Base64 in tracking JSON. The front-end image cache in `assets/js/image-cache.js` adds a bounded local persistence layer on top of the browser HTTP cache: images up to 128 KiB are cached as data URLs in LocalStorage, while larger images are stored as Blobs in IndexedDB. LocalStorage image entries are capped at 20 items and approximately 1.5 MiB total; IndexedDB image entries are capped at approximately 64 MiB. Versioned public image URLs are retained for up to 30 days, while bundled static images use a 24-hour cache lifetime. Cache eviction is least-recently-used and storage failures fall back to the original network image request. Dashboard upload previews and unsaved Base64 selections are deliberately excluded. Bundled static images also use Cloudflare Pages `_headers` with browser HTTP-cache directives. Firestore rules remain closed to direct browser access.

This repository is configured for the following deployment arrangement:

- Git repository: GitHub
- Hosting and automatic deployments: Cloudflare Pages
- Backend/API: Cloudflare Pages Functions in `functions/`
- Firebase connection: `FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_API_KEY` encrypted secrets
- Static output directory: repository root (`.`); no frontend build command is required

## 1. Prerequisites

Have the following ready before deployment:

- A GitHub account and Git installed on your computer.
- A Cloudflare account with access to Workers & Pages.
- A Firebase project with Cloud Firestore and Email/Password Authentication enabled.
- Node.js (LTS) and npm if you plan to run the project locally. The local server uses Wrangler through `npx`; the website itself does not need an npm build step.

## 2. Prepare Firebase

Complete this setup once for the Firebase project that Traacking will use.

### 2.1 Create the Firebase project and enable services

1. Open the [Firebase Console](https://console.firebase.google.com/) and create or select the project for Traacking.
2. Open **Build → Firestore Database** and create a Cloud Firestore database in **Native mode**. Choose the location that is appropriate for your application; Firestore database location cannot be changed after creation.
3. Open **Build → Authentication → Sign-in method** and enable **Email/Password**.
4. Create the operator accounts in **Authentication → Users**. This application provides a login flow; it does not provide a public sign-up or registration screen.
5. Open **Project settings → General** and copy the Firebase Web API key for `FIREBASE_API_KEY`. The backend reads the project ID from the `project_id` property inside the service-account JSON created below. The API key and service-account JSON must belong to the same Firebase project.

### 2.2 Create the service-account key

1. In the Google Cloud Console for the same Firebase project, open **IAM & Admin → Service Accounts**.
2. Create or select a service account for the Traacking backend.
3. Grant that service account the **Cloud Datastore User** role (`roles/datastore.user`) on the Firebase/Google Cloud project. This grants the Firestore data access used by the API.
4. Open the service account's **Keys** tab, choose **Add key → Create new key → JSON**, and download the JSON key file.
5. Keep this file private. It contains a private key that gives the backend access to Firestore. Do not upload it to GitHub, put it in website JavaScript, or send it in chat.

The complete JSON key file is used as the value of `FIREBASE_SERVICE_ACCOUNT`. The backend reads `project_id`, `client_email`, and `private_key` from that JSON.

### 2.3 Deploy the Firestore rules

The included `firestore.rules` file permits public `get` access only to `preferences/settings`; direct listing and all client writes are denied. Every other direct client read/write is denied. Dashboard/private API paths require a valid Firebase session before they access any document under `private`. Public pages and the public preferences API read only `preferences/settings`; they never read the `private` collection.

Install the Firebase CLI if it is not already installed, authenticate, select the correct Firebase project, and deploy the rules from the project root:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules
```

When `firebase use --add` asks which project to use, select the same Firebase project used for the Web API key and service-account JSON. Review the selected project before deploying the rules.

## 3. Upload this project to GitHub

The repository already contains a `README.md` and `.gitignore`. When creating the GitHub repository, do not create another README, license, or `.gitignore` on GitHub; create an empty repository and push this project into it.

### 3.1 Create an empty GitHub repository

1. Sign in to [GitHub](https://github.com/).
2. Select **New repository**.
3. Enter a repository name, for example `traacking`.
4. Choose **Private** or **Public** according to your preference. A private repository is a good default for an application project.
5. Leave **Add a README file**, **Add .gitignore**, and **Choose a license** unchecked.
6. Create the repository and copy its HTTPS URL. It will look like `https://github.com/YOUR-USERNAME/traacking.git`.

### 3.2 Open the project folder in a terminal

Extract the project ZIP first. Open Terminal, PowerShell, or Git Bash in the folder that contains `wrangler.toml`, `index.html`, `functions/`, and `assets/`. Do not run the Git commands from the parent folder that merely contains the extracted project folder.

For example, in PowerShell:

```powershell
cd "C:\path\to\traacking"
```

In macOS/Linux/Git Bash, use the corresponding path:

```bash
cd /path/to/traacking
```

Confirm that the project root contains `wrangler.toml`, `_routes.json`, `index.html`, and the `functions` directory before continuing.

### 3.3 Initialize Git and push the first version

Run these commands from the project root. Replace the example remote URL with the URL copied from your GitHub repository:

```bash
git init
git add .
git status --short
git commit -m "Initial Traacking project"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/traacking.git
git remote -v
git push -u origin main
```

Before committing, inspect the output of `git status --short`. The real `.dev.vars` file must **not** appear as a staged file. The safe `.dev.vars.example` template should appear. This project’s `.gitignore` is configured to ignore local secrets while allowing the example template to be committed.

If Git says `remote origin already exists`, update it instead of adding it again:

```bash
git remote set-url origin https://github.com/YOUR-USERNAME/traacking.git
git remote -v
git push -u origin main
```

GitHub may ask you to authenticate. Use the browser sign-in prompt from Git Credential Manager, GitHub CLI, or an SSH key. Do not put a password or personal access token directly into the remote URL or commit it to the project.

### 3.4 Push future project updates

After editing the project, run the following from the same project folder:

```bash
git status
git add .
git commit -m "Describe the update"
git push
```

The first push uses `-u origin main` to set the upstream branch. Later `git push` commands can use that saved upstream. Once Cloudflare Pages is connected to this repository, a push to the production branch automatically starts a new deployment.

## 4. Connect the GitHub repository to Cloudflare Pages

Cloudflare Pages can watch the GitHub repository and deploy automatically whenever you push a commit.

1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Open **Workers & Pages**.
3. Select **Create application** and choose **Pages** / **Connect to Git** (the wording may vary slightly in the dashboard).
4. Choose **GitHub** and authorize Cloudflare to access GitHub. Grant access to the `traacking` repository you created. If it does not appear, update the GitHub App repository access and retry.
5. Select the Traacking repository and begin setup.
6. Use these build settings:

   | Setting | Value |
   | --- | --- |
   | Project name | `traacking` (or the Pages project name you choose) |
   | Production branch | `main` |
   | Framework preset | `None` / no framework |
   | Build command | Leave blank |
   | Build output directory | `.` |
   | Root directory | Leave at the repository root / default |

7. Save and deploy. This project is already a static HTML/CSS/JavaScript site; it does not use `npm run build`. The `wrangler.toml` file declares `pages_build_output_dir = "."` and the project’s compatibility date.
8. Confirm that the first deployment completes and note the generated `*.pages.dev` address.

**Important:** Keep `functions/`, `_routes.json`, `wrangler.toml`, and the static site files in the repository root. Cloudflare must deploy the repository root so it can discover the Pages Functions. The included `_routes.json` invokes Functions for all page routes so `functions/_middleware.js` can inject the saved site title and branding before any HTML page reaches the browser. Static files under `/assets/*` bypass the middleware; API requests pass through it but return immediately unless they are HTML documents.

For an existing Pages project, connect or change the Git repository under that project’s build/deployment settings rather than creating a duplicate project.

## 5. Configure Firebase runtime values in Cloudflare

Configure these two values for the Pages Functions runtime as encrypted secrets. The backend reads the Firebase Project ID directly from the `project_id` property inside the service-account JSON. These values are read only by server-side Functions. Do not add a `VITE_`, `NEXT_PUBLIC_`, or other prefix, and do not place credentials in frontend HTML or JavaScript.

| Name | Value | Cloudflare storage |
| --- | --- | --- |
| `FIREBASE_SERVICE_ACCOUNT` | The complete JSON contents of the service-account key file for the Firebase project | Secret (encrypted) |
| `FIREBASE_API_KEY` | The Firebase Web API key from Project settings → General | Secret (encrypted) |

**A separate `FIREBASE_PROJECT_ID` variable is not used or required.** The backend reads the project ID from `project_id` inside `FIREBASE_SERVICE_ACCOUNT`. Do not add a third project-ID binding to Cloudflare or to `.dev.vars`. If an older deployment already has a separate `FIREBASE_PROJECT_ID` variable, you can remove it from the Production and Preview environments. Keep the `project_id` property inside the service-account JSON; it is still required.

### 5.1 Add the variables and secrets in the Cloudflare Dashboard

1. Open **Workers & Pages** in the Cloudflare Dashboard.
2. Select the Traacking Pages project.
3. Open **Settings → Variables and Secrets**.
4. Under the runtime variables/secrets section, choose **Add**.
5. Enter the name `FIREBASE_SERVICE_ACCOUNT` exactly. Paste the **entire service-account JSON** as the value, not just the private key. Choose **Encrypt** / **Secret**, then save it.
6. Add a second secret named `FIREBASE_API_KEY`. Paste the Web API key from the same Firebase project, choose **Encrypt** / **Secret**, and save it.
7. Configure both secrets for **Production**. Also configure them for **Preview** if you want non-production branches and pull-request preview deployments to use Firebase. Cloudflare environments are configured separately, so do not assume a Production value automatically populates Preview.
8. After saving or changing secrets, trigger a fresh deployment of the relevant branch so the deployment runs with the updated values. Open **Deployments** and retry the latest deployment, or push a new commit.

Keep both values (`FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_API_KEY`) encrypted. The backend obtains the Firebase project ID from the service-account JSON and uses it for Firestore requests. No separate `FIREBASE_PROJECT_ID` Cloudflare variable is read by this application.

### 5.2 Verify the names and values

The names must match exactly, including capitalization:

```text
FIREBASE_SERVICE_ACCOUNT
FIREBASE_API_KEY
```

The service-account JSON and API key must belong to the same Firebase project. The backend reads the `project_id`, `client_email`, and `private_key` properties from the service-account JSON. Do not paste the JSON into the `wrangler.toml` file, GitHub repository settings, or any frontend file. Cloudflare Pages Functions receive these values as runtime bindings, and the backend validates the JSON fields before making Firebase requests.

## 6. Run Traacking locally

Local development uses Wrangler to serve both the static website and the Pages Functions. The project already includes `wrangler.toml`, so you do not need a separate application build command.

### 6.1 Create your local `.dev.vars` file

The repository includes `.dev.vars.example`, which contains placeholders only. Copy it to a new file named `.dev.vars` in the same folder as `wrangler.toml`.

**Windows PowerShell:**

```powershell
Copy-Item .dev.vars.example .dev.vars
notepad .dev.vars
```

**macOS/Linux/Git Bash:**

```bash
cp .dev.vars.example .dev.vars
nano .dev.vars
```

Replace the placeholder values with your real Firebase values:

```dotenv
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"YOUR_FIREBASE_PROJECT_ID","private_key_id":"YOUR_PRIVATE_KEY_ID","private_key":"-----BEGIN PRIVATE KEY-----\\nYOUR_PRIVATE_KEY_CONTENT\\n-----END PRIVATE KEY-----\\n","client_email":"YOUR_SERVICE_ACCOUNT_EMAIL","client_id":"YOUR_SERVICE_ACCOUNT_CLIENT_ID","token_uri":"https://oauth2.googleapis.com/token"}
FIREBASE_API_KEY=YOUR_FIREBASE_WEB_API_KEY
```

The example above is a format illustration, not a real credential. For `FIREBASE_SERVICE_ACCOUNT`, paste the **complete JSON key file on one physical line** after the equals sign. Keep the newline escape sequences in the downloaded JSON private key intact (they appear as `\n` in the JSON file). Do not turn them into physical line breaks inside the dotenv value, and do not add extra quotation marks around the complete JSON.

For `FIREBASE_API_KEY`, paste only the Web API key value after the equals sign. The project ID is already included in the service-account JSON under `project_id`; do not add a separate `FIREBASE_PROJECT_ID=...` line. The `.dev.vars.example` file in the repository contains placeholders only and can be copied as the starting point for local configuration.

### 6.2 Start the local Pages server

Open the terminal in the project root and run:

```bash
npx wrangler@latest pages dev .
```

The first run may ask permission to download Wrangler; approve it. Wrangler reads the local `.dev.vars` file and the `wrangler.toml` configuration. The `.` argument serves the repository root, which is also the configured Pages output directory. By default, the site is served at:

```text
http://localhost:8788
```

Open that address in your browser. The static pages are served locally, and requests to `/api/*` are handled by the Functions in `functions/api/[[path]].js`.

Stop the server with **Ctrl+C** in the terminal.

### 6.3 Important local-testing notes

- `.dev.vars` is for your computer only. It is ignored by Git and must never be committed or shared.
- `.dev.vars.example` is a safe template containing placeholders. It is allowed in GitHub so a new developer can copy it.
- Local testing connects to the Firebase project whose credentials you put in `.dev.vars`. It is not an isolated Firebase emulator. Use a separate development Firebase project if you do not want local tests to change production data.
- When you change values in `.dev.vars`, restart the Wrangler server.
- If the API responds that Firebase is not configured, confirm that `.dev.vars` is in the same directory as `wrangler.toml`, both exact variable names are present, and neither value is still a placeholder.

## 7. Normal development and automatic deployment

The expected workflow is:

1. Make changes in your local project folder.
2. Run `npx wrangler@latest pages dev .` from the project root and test the site and its `/api/*` requests locally.
3. Review changed files with `git status`.
4. Commit and push the changes to GitHub.
5. Cloudflare Pages detects the push and starts a deployment automatically.
6. Open the Cloudflare Pages project’s **Deployments** page to review the build result. Production-branch commits update the production site; other enabled branches create preview deployments.

Cloudflare's Git integration can also show deployment status and preview links in GitHub pull requests. Configure the correct production branch in the Pages project if it is not `main`.

## 8. Security checklist

- Never commit `.dev.vars`, the downloaded service-account JSON file, private keys, or secret values.
- Keep `.dev.vars.example` placeholder-only. Do not replace its placeholders with live credentials.
- Store both `FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_API_KEY` as encrypted Cloudflare Secrets.
- Configure the required values separately for Production and Preview if both environments are used.
- Do not put Firebase service-account values into `wrangler.toml`, source files, GitHub commits, public issue trackers, or screenshots.
- If a private key is ever committed or shared, revoke/delete that key in Google Cloud IAM, create a replacement, and update Cloudflare and local `.dev.vars`.
- Only trusted operators should have access to the Firebase project, service account, and Cloudflare Pages project.

## 9. Troubleshooting

| Symptom | What to check |
| --- | --- |
| API says `Firebase is not configured` | Confirm `FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_API_KEY` exist in `.dev.vars` locally or in the relevant Cloudflare environment. |
| `FIREBASE_SERVICE_ACCOUNT must contain valid service-account JSON` | The complete JSON must be valid and on one physical line in `.dev.vars`. Do not remove JSON quotes or commas. |
| `FIREBASE_SERVICE_ACCOUNT is missing project_id, client_email or private_key` | Make sure you pasted the full service-account JSON file rather than a subset. |
| Service-account authorization fails | Check that the key is active, the private key has not been altered, and the service account has `roles/datastore.user` on the correct project. |
| Firestore returns permission/authorization errors | Verify the service account belongs to the same Firebase project and has the required IAM role. |
| Login fails | Confirm Email/Password is enabled in Firebase Authentication, the operator account exists, and `FIREBASE_API_KEY` belongs to the same project. |
| Website branding still shows a default title | Confirm the all-page route matcher is deployed in `_routes.json`, both Firebase secrets are configured, and Cloudflare deployed `functions/_middleware.js`. The loader uses the configured Traacking identity if the Firestore settings request fails. |
| Website loads but `/api/*` does not work | Confirm `functions/` and `_routes.json` were pushed and Cloudflare is deploying the repository root. |
| Cloudflare reports a build configuration problem | Use no framework preset, leave the build command blank, set output directory to `.`, and keep the root directory at the repository root. |
| Production works but Preview does not | Add both Firebase secrets to the Preview environment and redeploy the preview branch. |
| Wrangler says it cannot find local credentials | Confirm `.dev.vars` is beside `wrangler.toml`, not one folder above or below it, then restart Wrangler. |

## 10. Official setup references

- [GitHub Docs: Add locally hosted code to GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)
- [Cloudflare Pages: GitHub integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)
- [Cloudflare Pages: Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Cloudflare Pages: Functions bindings and secrets](https://developers.cloudflare.com/pages/functions/bindings/)
- [Cloudflare Pages: Local development](https://developers.cloudflare.com/pages/functions/local-development/)
- [Cloudflare Workers: Local environment variables and `.dev.vars`](https://developers.cloudflare.com/workers/local-development/environment-variables/)

## Firestore structure

```text
shipments/{shipmentId}
  images/{imageId}
  locationHistory/{entryId}

testimonials/{testimonialId}

preferences/settings              # website-safe settings; public get only
preferences/translate              # API-managed translator settings; direct client access denied

private/settings                  # authenticated operational preferences only
private/smtp                      # authenticated SMTP configuration (server-side delivery)
private/contactInfo
  shipments/{shipmentId}
private/archives
  items/{archiveId}
    images/{imageId}             # shipment archive copies only
    locationHistory/{entryId}    # shipment archive copies only

siteAssets/{assetKey}
```

There is no `users` collection, no owner field, and no per-user partitioning. All authenticated operators share the same shipments, testimonials, archives, settings, and operational controls. The Archives tab is backed by the private `private/archives/items` subcollection. Each archive item has an explicit `type` (`shipment` or `testimonial`), `sourceCollection` (`shipments` or `testimonials`), `recordId`, archive timestamps, and a complete `record` snapshot. Archiving uses a copy-then-delete lifecycle: Cloudflare first writes the complete source record into the private archive and, for shipments, copies the private contact document plus all image and location-history subcollection documents. It verifies the related-document counts and marks the archive item `state: "complete"` before it marks the source hidden and deletes the original source document and related documents. An incomplete copy is rolled back and the original source is left untouched. If source deletion has a transient failure after the snapshot is complete, the source remains hidden and archive loading retries cleanup. The typed full snapshot is only returned by the authenticated Archives API. Restoring rebuilds the original source record and its related documents from the archive snapshot, removes the private archive copy, and only then makes the source visible again. Permanent deletion removes the archive root and its nested shipment copies. Undo can reconstruct the deleted archive snapshot from the server-returned undo snapshot. A private archive item has this shape:

```json
{
  "id": "shipment_TR-20481",
  "type": "shipment",
  "sourceCollection": "shipments",
  "recordId": "TR-20481",
  "record": { "id": "TR-20481", "status": "In Transit" },
  "contactInfo": { "shipmentId": "TR-20481", "email": "recipient@example.com", "phone": "+237600000000" },
  "state": "complete",
  "archivedAt": "timestamp",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

For testimonials, `type` is `testimonial` and `sourceCollection` is `testimonials`. The record ID is the ID in the original source collection. The archive API validates the type/source-collection pairing rather than accepting arbitrary collection names from the browser.

Shipment recipient email and phone are stored at `private/contactInfo/shipments/{shipmentId}` and linked to the shipment through `contactInfoId`. Public shipment lookup never returns that private contact document.

`preferences/settings` contains the public-facing Preferences fields as direct fields: `siteTitle`, `siteBranding`, `siteDescription`, `contactEmail`, `contactPhone`, `scripts`, `preferredLanguage`, the `setupComplete` marker, and timestamps. Public visitors may read this single document; they cannot list the `preferences` collection or write to it. This document must contain only information intended for public display or page rendering. `private/settings` contains only authenticated operational settings, currently the shipment-ID `prefix` and `length`, plus private timestamps. All access to `private` is mediated by Cloudflare Pages Functions after Firebase session validation; direct browser access is denied by Firestore rules. Existing installations are migrated on their next authenticated dashboard request: legacy website fields are copied into `preferences/settings`, removed from `private/settings`, and the old `sitePreferences/public` mirror is retired. The shipment-ID `prefix` and `length` are never published. The `prefix` is 1–3 uppercase letters selected by the operator. `length` is the exact number of generated characters after a mandatory hyphen separator (5–10); there is no separate suffix field. Shipment IDs use the format `{prefix}-{generatedCharacters}`. The generated portion uses a balanced letter-count rule: lengths 5–6 contain 2 randomly selected uppercase letters, lengths 7–8 contain 3, and lengths 9–10 contain 4. Every remaining generated character is a digit. The generated characters are shuffled with a cryptographically secure Fisher–Yates shuffle, so uppercase letters and digits can appear in any position while preserving the required counts. Examples: prefix `LS` with length `5` can produce `LS-A1B23` or `LS-1A23B`; length `7` can produce `LS-1A2B3C4`; length `10` can produce `LS-1A2B3C4D56`. Legacy saved lengths above `10` are automatically normalized to `10` when settings load. IDs are checked for collisions and the shipment document is created with Firestore create-only semantics, so concurrent operators cannot overwrite an existing shipment. Existing shipment IDs are not rewritten; the new format applies to newly created shipments. The SMTP setup form has no editable sender-name field. The SMTP `From` display name uses the `name` value supplied to the server-side email sender: public Get Help notifications use the visitor’s submitted name, while customer shipment notifications use the `siteBranding` preference. The SMTP setup has no Reply-To email field and outbound messages do not add a `Reply-To` header; replies use the configured From email address. The public Get Help browser payload contains only `name`, `email`, `subject`, and `message`; its hidden honeypot input is checked before submission and is not included in the request payload.

The dashboard's **System Access → Assets** tab stores the site icon, social-sharing (OG) image, homepage hero, air/ocean/road freight images, warehouse image, pet-delivery illustration, Track & Trace background, and 404 illustration as separate documents in `siteAssets/{assetKey}`. These public assets are available through the public assets endpoint and remain editable by authenticated dashboard operators.

The Get Help form posts to the active site host at `/api/send`. This is the only application endpoint for email delivery; `/api/contact` is not supported and there is no alternate email route. Browser API requests (including shipment and dashboard data endpoints) resolve against `window.location.origin`, so deployments on custom domains automatically use that domain rather than a hardcoded API host. Cloudflare Pages Functions validates the submission and delivers the HTML notification through the SMTP configuration stored in `private/smtp`. The admin recipient is the configured site contact email. After the admin notification is accepted by SMTP, the server sends a separate HTML acknowledgement to the visitor's submitted email address. The acknowledgement uses the site branding as its From display name and confirms receipt without promising a specific response time. If the admin email succeeds but the visitor acknowledgement fails, the original submission remains successful and the failure is logged; the visitor is not asked to resubmit a request already delivered to the admin. Customer notifications use `{ name, to, subject, message }` and require an authenticated dashboard session. SMTP credentials are read only by the server-side `/api/send` handler and are never returned to visitors.


## Public Track & Trace lookup

The public Track & Trace form first resolves a shipment using the exact Firestore document key `shipments/{shipmentId}`. For older/imported records only, if that document key is absent, it performs an indexed exact-equality query against the `id` field in the `shipments` collection; it does not scan or download the full collection and does not search testimonials, private contact information, or other root collections. The response keeps the visitor-facing tracking number separate from the canonical Firestore document key so related images, history, status polling, and dashboard links use the correct document. Archived or unknown shipment IDs return a not-found response. The response removes recipient email/phone and private contact fields.

For the initial tracking view, the API also loads only the selected shipment's own `images` and `locationHistory` subcollections so its image gallery and movement history can be rendered. The page then polls a lightweight `/api/public/shipments/{shipmentId}/status` endpoint every two seconds. That polling endpoint reads only `shipments/{shipmentId}` and does not reload images or history, reducing Firestore reads and transferred data while keeping status, current location, and Live Route progress synchronized. The tracking page is read-only; changing status, saving a location, editing Live Route settings, and completing a route require the authenticated dashboard.

## Images

Every image uploaded through the dashboard is resized/compressed in the browser, converted to a Base64 data URL, and rejected unless its encoded Base64 payload is no larger than 200 KB. Cloudflare Functions independently validate the MIME type and Base64 size before writing image documents to Firestore. Shipment images live in the shipment's `images` subcollection; site images live in `siteAssets` as individual documents.
The shipment create/edit form renders selected and previously saved shipment images as clickable square preview cards. Cards are constrained to 250–400 px in width and height, use a 1:1 aspect ratio, and open the image in a larger accessible preview dialog. Each card retains an independent remove action.

The packaged files under `assets/images` are static fallback assets. A saved Firestore asset overrides the matching fallback on public pages.

## Cloudflare Pages Functions

`functions/api/[[path]].js` exposes the application API. `functions/_lib/firebase.js` handles Firebase Authentication, service-account OAuth, Firestore REST access, serialization, cookies, and image validation.

The Firebase refresh token is stored only in a `Secure`, `HttpOnly`, `SameSite=Lax` host-only cookie. The browser never receives the Firebase service-account key or an Admin access token.

## Notes

- The app has no seeded shipment, testimonial, contact, or archive records. New Firebase collections/documents are created by actual application operations.
- The Dashboard's Archives tab contains complete, typed snapshots in `private/archives/items`. Archiving verifies the full copy first, then deletes the active source record; shipment contacts, images, and location history are copied and removed with it. Restoring recreates the active record and its related data from that snapshot. Password changes require the current password and reauthenticate through Firebase Authentication before updating the account.
- Live-route settings are persisted on the shipment. The dashboard map animates the marker along the route geometry while the shipment is In Transit, pauses/resumes the timer when status changes, and calls an idempotent completion endpoint at the endpoint. Completion writes the endpoint location and status once, appends one route-linked location-history entry, and disables the automation. Public Track & Trace can display the route but cannot complete or write it.
- Email delivery is centralized through this site's same-origin `POST /api/send` route. The browser posts to the active host (including custom domains); the Pages Function reads the private SMTP configuration and delivers the message directly through the configured SMTP server. It does not call a hardcoded external relay or recursively call its own `/api/send` route. The public Get Help form sends an admin email to the configured site contact email when submitted. Dashboard data-save operations—including creating or editing shipments, testimonials, preferences, and site assets—do not send emails automatically. A customer shipment email is sent only when an operator explicitly chooses the shipment's **Notify** action (message or status update). The word “Notify” describes the operator's UI action only; it is not included in the email payload. The Get Help request contains exactly `name`, `email`, `subject`, and `message`; the server uses the visitor’s `name` as the SMTP From display name for the admin notification, whose payload contains `name`, `subject`, and `message`. After that notification is sent, the server sends a visitor confirmation to the submitted email address using `name`, `to`, `subject`, and `message`, with `name` set to the Site Branding value from Preferences. Customer shipment payloads also contain exactly `name`, `to`, `subject`, and `message`, with `name` set to Site Branding. Neither email payload includes `notify`, `admin`, `customer`, or `replyTo` fields. Sign-in credentials and public Track & Trace lookups are deliberately excluded.
- Browser storage is used only for non-sensitive interface state such as selected dashboard tab, sidebar width, and pull-to-refresh state. It is not used as the data store or authentication system. Shipment, private contact, testimonial, preference, and asset operations require a live request to Cloudflare Functions. SMTP delivery uses implicit TLS on port 465 or STARTTLS on other supported submission ports such as 587. Cloudflare blocks outbound TCP connections on port 25, so the SMTP settings endpoint rejects that port. This version does not queue offline edits.


## Live chat and public contact details

The Preferences field is labelled **Live Chat Script**. Paste the embed code supplied by the live chat provider. It is injected on supported public pages and excluded from Access, Dashboard, Track & Trace, and 404 pages. Exclusions normalize folder URLs and direct `index.html`/`404.html` routes. Only trusted provider embed code should be used because it executes as page JavaScript.

On the Get Help page, the Email and Phone cards are independently conditional. An empty email hides only the email card; an empty phone hides only the phone card. If both are empty, the entire contact-details section is hidden and contributes no layout space. If only one value is present, its card uses the available row width.


## Contact form and email notifications

The Get Help form submits to the same-origin `POST /api/send` endpoint. This is the only application email endpoint; there is no `/api/contact` alias or alternate email-delivery fallback. The route validates the public form fields and creates the admin payload `{ "name": "<visitor name>", "subject": "New Message", "message": "..." }`. The admin payload intentionally has no `to` field. After the admin email succeeds, the server sends a second confirmation email to the visitor using `{ "name": "<site branding>", "to": "<visitor email>", "subject": "We've received your message", "message": "<HTML confirmation>" }`.

Dashboard data forms continue to use their normal data-saving endpoints. Creating or updating shipments, testimonials, preferences, site assets, or initial setup does **not** automatically send an email. To email a shipment customer, an operator must explicitly choose the shipment's **Notify** action and select a message or status notification. The authenticated `POST /api/shipments/{id}/notification` action authorizes the operator and retrieves the shipment's private recipient email; the actual delivery is then performed through the same-origin `/api/send` route using the customer payload `{ "name": "<site branding>", "to": "customer@example.com", "subject": "Shipment Update", "message": "..." }`.

Customer payloads posted to `/api/send` must include a valid `to` address and are accepted only with an authenticated dashboard session. The server sends the customer payload with exactly four keys: `name`, `to`, `subject`, and `message`. The public Get Help form builds its admin payload server-side with exactly three keys: `name`, `subject`, and `message`; the browser cannot choose an arbitrary recipient. The separate visitor confirmation is built server-side with exactly four keys: `name`, `to`, `subject`, and `message`. If the admin email succeeds but the confirmation email fails, the visitor's request remains accepted and the confirmation failure is logged. Neither payload includes `notify`, `admin`, `customer`, or `replyTo`. The hidden contact-form honeypot is checked before submission; an empty honeypot field is omitted from the JSON payload. No external email-provider URL is hardcoded in the application. The browser uses the current site host’s `/api/send` endpoint, and the server connects to the privately configured SMTP host.


## First-install dashboard setup gate

When an authenticated user opens the dashboard, the app checks the saved global settings in Firestore before allowing dashboard data or private dashboard APIs to load. If the site has not been configured, the dashboard displays a required **Set up your site** screen inside the workspace. It is not a modal and is not available as a sidebar or off-canvas navigation item.

The first-run screen requires these six values:

- **Site title** — the full website and browser-title brand name.
- **Site branding** — the shorter name used in the dashboard and public site header.
- **Contact email address** — the site's public contact address.
- **Shipment ID prefix** — one to three letters; generated IDs include a dash after this prefix.
- **Generated ID length** — an integer from 5 through 10, excluding the prefix and dash.
- **Preferred language** — one of the supported translator languages; this also becomes the translator's default language.

Select **Save preferences and continue** to persist the values to their appropriate documents: website identity, contact details, preferred language, and setup status are stored in `preferences/settings`; the shipment-ID prefix and generated length are stored in `private/settings`; and the translator default is stored in `preferences/translate`. The dashboard navigation becomes available in the same session after setup is saved successfully. These values remain editable later from System Access → Preferences; translator settings are opened from the Translator card within that tab.

The setup screen has no skip action or navigation item. It remains visible until the server confirms that setup has been saved. If the API or network cannot verify setup status, the dashboard displays a retry screen instead of exposing dashboard data or assuming setup is incomplete.

### Backend enforcement

- `GET /api/dashboard/setup` — authenticated status check and current setup values.
- `PATCH /api/dashboard/setup` — authenticated, validated first-run save.
- All other authenticated private/dashboard API operations require completed setup and return HTTP `403` with code `setup_required` until it is complete.

Existing installations with previously customized and valid site title, branding, prefix, or generated length are recognized as configured for backwards compatibility. A brand-new settings document starts with factory defaults and `setupComplete: false`, so the enforced first-run setup screen is shown inside the dashboard workspace, with no sidebar or off-canvas navigation item.

## Fresh-install preview placeholders

A fresh installation now displays clearly marked sample values on the public site so the owner can preview the layout before entering real branding and contact information:

- Site title: `Your Site Title` (browser title and SEO branding fallback)
- Site branding: `Your Brand` (header and footer brand text)
- Contact email: `your@email.com`
- Contact phone: `+1 234 567 8900`

The contact cards are styled as examples and explicitly say that the sample details should be replaced in Dashboard → Preferences. The frontend creates these sample labels only when the public API reports that first-run setup is incomplete; the sample email and phone are **not saved to Firestore**, are not returned as real contact details by the API, and must not be treated as working contact methods. The first-run setup gate still requires the owner to save a real Site Title, Site Branding, Contact Email, shipment ID prefix, generated ID length, and Preferred Language before accessing the dashboard.

After setup is complete, the public website displays only the saved contact email and phone. If either saved contact value is blank, its card is hidden; if both are blank, the entire contact details section is hidden without leaving reserved space. The Dashboard → Preferences inputs also show example placeholders to guide the owner when entering their own values.

## Live-route availability

The Live Route editor is available only when the shipment's saved current status is **In Transit**. The entry button in the Status and Location modal remains disabled for all other statuses and explains why it is unavailable. The map UI checks the current saved status again when opening the editor, picking an endpoint, and saving route settings; if the status changes away from In Transit while the editor is open, the editor is closed. The Pages Functions API rejects attempts to start, reconfigure, or complete a live route when the shipment is not In Transit. It accepts only a pause-only update that preserves the existing route configuration and server-derived elapsed time, preventing a non-transit request from changing the route or jumping its timer. When a status change is saved through either the current-location endpoint or the general shipment-update endpoint, the backend pauses or resumes an enabled route timer in the same shipment write. A paused route retains its elapsed time and resumes when the status returns to In Transit. Existing route automation can still be disabled when a shipment is in another status, and completed-route retries remain idempotent.

## Frontend website translator

The dashboard exposes translator settings through a clickable **Translator** card inside System Access → Preferences. The Translator card opens the existing settings panel; the separate Translator sidebar item has been removed. The card appears before **Advanced**, which remains the final settings card. Operators can enable or disable the visitor-facing language selector, choose available languages, and set a default language for new visitors. The selector is added to the public home, services, Track & Trace, testimonials, Get Help, privacy, terms, and 404 pages. It is intentionally not shown on the sign-in or dashboard screens. Site branding is excluded from translation: the configured branding name, site title, header/footer brand text, and document title are marked as non-translatable. The translator script also exits on `/access` and `/dashboard` routes (including nested and explicit `index.html` paths).

The translator preferences are stored in Firestore as a document in the `preferences` collection:

- **Document path:** `preferences/translate`
- **`enabled`**: Boolean controlling whether the public language selector appears.
- **`languages`**: Array of supported Google Translate language codes selected in the dashboard.
- **`defaultLanguage`**: Language code preselected in the required first-visit language prompt. It must also be present in `languages`.
- **`provider`**: `google-translate`.
- **`sourceLanguage`**: `en` (English).
- **`schemaVersion`**: Translator settings schema version (`2` with the default-language field).
- **`createdAt` / `updatedAt`**: Timestamps maintained by the backend.

The backend creates this document with the default supported-language list and English as the default language on the first public preferences read if it does not exist. Dashboard reads and updates use authenticated `GET /api/preferences/translator` and `PATCH /api/preferences/translator` requests. Public pages receive only the non-sensitive `enabled`, `languages`, and `defaultLanguage` settings as part of `GET /api/public/preferences`; the browser never connects directly to Firestore. The included Firestore rules therefore remain deny-by-default.

The visitor-facing selector uses Google's browser translation widget. Whenever translation is enabled, a square **Languages** icon button appears in the public site header immediately to the right of the primary call-to-action on desktop and mobile, even when the visitor's browser language already matches the configured default. The first-visit prompt remains conditional: it appears as a required, non-dismissible choice only when the detected browser language differs from the configured default, at least one alternative language is available, and the visitor has not already saved a language choice. A supported browser language is preselected; otherwise the configured default is preselected. The visitor's choice is remembered in that browser's local storage, and the header language button remains available for changing it on later visits. Shipment IDs, addresses, and selected tracking values are marked as non-translatable so translation does not alter those dynamic values.

## Page loaders

All 11 page loaders (public pages, Access, Dashboard, 404, and Offline) use a server-first identity. Cloudflare Pages middleware reads `siteTitle` and `siteBranding` before returning each HTML page, writes the title into the loader heading, and writes exactly `Loading {site branding}…` below it. A trailing generic `Website` suffix is removed from either displayed identity (including repeated suffixes), without changing the saved Firestore values. The HTML response also removes the loader's initial `hidden` state, so both identity lines are present on first paint without waiting for `site-config.js` or the loader controller. If the Firestore settings request fails, the middleware uses the application's own `Traacking` site identity rather than leaving the loader blank or showing generic copy. The standalone offline page uses the most recently cached title and branding from a previous successful visit. It does not invent generic fallback text if no identity has ever been cached. Public loaders wait for essential page readiness and site configuration with a timeout; Access waits for session restoration with a fallback timeout; Dashboard waits for authentication and first-run setup verification. Existing form, map, and section skeleton loaders remain independent. The loaders use a thin animated progress line without a spinning ring and respect reduced-motion preferences.

## Tracking activity notifications

Successful public shipment lookups send an administrator notification to the site contact email using the saved SMTP configuration. The notification includes the tracking ID, lookup activity, UTC date/time, and successful result; it does not include a Source row or visitor personal information. Notifications are triggered only after the initial public shipment details lookup succeeds, never by background status polling or the embedded dashboard map. The browser suppresses repeat notifications for the same tracking ID within the current tab session, and the API applies a server-side ten-minute duplicate guard per visitor IP and tracking ID. If email delivery fails, the guard is removed so a later lookup can retry; shipment tracking remains available regardless of notification delivery.

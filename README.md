# Catstream

Small pet-feeder camera monitor for iOS, Android, and web. It talks to the separate `catstream-api` service (a C# API reached through a Cloudflare Tunnel). Video URLs always come from that API's HLS proxy.

The app uses Expo SDK 58 and TypeScript. A phone's Expo Go app can lag the current SDK during a release; this project targets SDK 58. Web, a simulator, or a development build use this repo directly.

## Run

```bash
npm install
npx expo start
```

- Web: `npx expo start --web`
- iOS: `npx expo start --ios` (macOS with a simulator), or scan the QR code from Expo Go when the SDK matches
- Android: `npx expo start --android`

## Configuration

`EXPO_PUBLIC_API_BASE_URL` is the API origin, with no path. An empty string and an unset variable are the same. Expo config `extra.apiBaseUrl` receives that value and does not fill in a placeholder. An explicit empty env value wins over `extra`, so a web export cannot silently pick up `https://api.example.com`.

| Variable | Purpose | When empty or unset |
| --- | --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | Origin of catstream-api. | Web: same origin. Native: not configured. |
| `EXPO_PUBLIC_USE_FIXTURES` | Serve the screens from `src/api/fixtures.ts` instead of the network. | `false` |
| `EXPO_PUBLIC_ENTRA_TENANT_ID` | Entra tenant id for the web SPA. | Entra stays off. |
| `EXPO_PUBLIC_ENTRA_CLIENT_ID` | Entra SPA client id. | Entra stays off. |
| `EXPO_PUBLIC_ENTRA_API_SCOPE` | API scope, shaped like `api://<api-id>/CatStream.Access`. | Entra stays off. |

On web, empty means the app is served by catstream-api on the same origin. JSON calls use relative paths (`/health`, `/api/...`) with `credentials: 'same-origin'`, so cookies are sent. HLS playlists stay relative (`/api/video/...`) and resolve against `window.location.origin`. The player accepts that origin and rejects any other host. `hls.js` loads the relative playlist with `xhr.withCredentials`, and Safari plays the same relative URL, so relative segment URLs stay on the page origin and cookies are sent.

On native there is no page origin. An empty base URL does not call the network and the cameras screen shows "API base URL not configured". Set the full `https` URL for iOS and Android. `https://api.example.com` in `.env.example` is only an example, not a runtime fallback.

`app.config.ts` copies the env value into `extra` when Expo evaluates the config. Copy `.env.example` to `.env` for local overrides. `.env` is gitignored. Do not put access tokens or service-token secrets in `EXPO_PUBLIC_*` variables: Expo inlines those into the app bundle.

With fixtures on, cat names in the sample data are `cat-a` and `cat-b`. The screens render whatever names the payload contains.

## Web build

For same-origin hosting, leave the API base URL unset or empty when exporting:

```bash
EXPO_PUBLIC_API_BASE_URL= npx expo export --platform web
```

Static files are written to `dist/`. The export also copies `public/` to that root, including `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png`. `public/index.html` is the single-page template, so the built `index.html` links the manifest with `crossorigin="use-credentials"` and includes the Apple standalone meta tags. Native builds need the full `https` URL instead of an empty value.

## Device builds

Remote push does not work in Expo Go on Android. Use a development build:

```bash
npx expo install expo-dev-client
eas build --profile development --platform android
eas build --profile development --platform ios
```

`eas.json` has `development` (internal APK, dev client), `preview` (internal), and `production`. None of the profiles contain secrets.

`app.config.ts` sets `extra.eas.projectId` from `EXPO_PUBLIC_EAS_PROJECT_ID` when that variable is non-empty, and otherwise uses the committed EAS project id. Push token requests read `extra.eas.projectId`.

## Push notifications

On a physical iOS or Android device the app asks for permission, creates the Android `events` channel, then calls `getExpoPushTokenAsync({ projectId })`. It registers with `POST /api/push/tokens` and body `{ token, platform }`. If the token changes, the previous token is removed with `DELETE /api/push/tokens/{token}` and the new one is posted. The Settings toggle turns this on or off. Off sends `DELETE` for the current token. Tapping a notification opens the Events tab with `eventId` and `cameraId` from the notification data. That native path stays off on web.

The web build uses Web Push (VAPID) beside that native path. Settings shows Enable notifications only when `serviceWorker` is on `navigator` and `PushManager` is on `window`. The tap calls `Notification.requestPermission()` before any other await, then registers `/sw.js` at scope `/`, reads `GET /api/push/web/vapid-public-key`, subscribes, and `POST`s `PushSubscription.toJSON()` to `/api/push/web/subscriptions`. Disable unsubscribes in the browser and `DELETE`s `{ endpoint }` on that same path. JSON calls use the existing client, so an empty API base URL sends `credentials: 'same-origin'` and an absolute origin sends `credentials: 'include'`. On iPhone and iPad, outside standalone display, Settings tells the person to Add to Home Screen first. Web push on iOS 16.4+ works from that Home Screen app.

`public/sw.js` shows the push payload and, on click, focuses an open window and navigates it to `data.url` (or `/events`). With no open window it calls `openWindow`. Paths that are not same-origin app paths open `/events`. The worker has no fetch handler, so `/api` is not cached.

The access proxy must allow these same-origin requests with the session cookie and must not bypass them. A login redirect or an HTML challenge page breaks the manifest and the service worker. Serve `/sw.js` as JavaScript and `/manifest.webmanifest` as a manifest or JSON document.

- `GET /manifest.webmanifest` (the document link uses `crossorigin="use-credentials"`)
- `GET /sw.js`
- `GET /icon-192.png`, `GET /icon-512.png`, `GET /apple-touch-icon.png` (the Apple icon link also uses `crossorigin="use-credentials"`)
- `GET /api/push/web/vapid-public-key`
- `POST /api/push/web/subscriptions`
- `DELETE /api/push/web/subscriptions`

To test native push: install a development build on a device, sign in, enable notifications, and have the API send an Expo push whose data is `{ "eventId": "11111111-2222-4333-8444-555555555555", "cameraId": "cam1" }`.

To test web push on an iPhone (iOS 16.4 or later, HTTPS): open the site in Safari and sign in through the access proxy. Settings shows the Home Screen hint. Use Share, then Add to Home Screen, and open Catstream from the Home Screen. In Settings, tap Enable notifications and allow the prompt. A web push whose `url` is `/events` should focus that page. Disable notifications removes the browser subscription and deletes it on the API. Firefox on Android can enable notifications from the browser tab; it does not need the Home Screen step.

Infra and secrets, held by DevOps and EAS, not by this repo:

- An EAS project. The project id is committed in `app.config.ts` and can be overridden with `EXPO_PUBLIC_EAS_PROJECT_ID`.
- Android: FCM V1. When `GOOGLE_SERVICES_JSON` is set to a `google-services.json` path, the app config points `android.googleServicesFile` at that file. EAS file env vars provide the path at build time. The file stays gitignored and is not committed. The FCM service account key is uploaded with `eas credentials`, not committed.
- iOS: an Apple Developer account, and an APNs key uploaded with `eas credentials`.

## Checks

```bash
npm run lint
npm run typecheck
npm test
```

GitHub Actions runs those three on a self-hosted Linux runner (`linux`). Pull requests stop there.

## Deploy

A push to `main`, or a manual `workflow_dispatch` run, publishes the web export after those checks pass. The job runs on the same self-hosted runner as the API and does not use sudo. Pull requests do not deploy.

The export turns fixtures off and sets `EXPO_PUBLIC_API_BASE_URL` empty, then replaces the publish directory with `dist/`:

```bash
EXPO_PUBLIC_USE_FIXTURES=false EXPO_PUBLIC_API_BASE_URL= npx expo export --platform web
rsync -a --delete dist/ /opt/catstream-web/
```

An empty or unset `EXPO_PUBLIC_API_BASE_URL` is the same-origin web configuration, so the published app requests relative paths such as `/api/...`. The runner needs `rsync` on `PATH`.

### One-time setup

On the runner host, create the publish directory once and give it to the account that runs GitHub Actions. Pass that account as the only argument:

```bash
sudo deploy/setup-server.sh <runner-user>
```

That creates `/opt/catstream-web` owned by that account, which is what lets the deploy job publish without sudo.

Set `CATSTREAM_WEB_ROOT` on the API to the published directory (`/opt/catstream-web`) so the API serves these files.

## API

Types live in `src/api/types.ts`. The client calls:

- `GET /health`
- `GET /api/cameras`
- `GET /api/events?limit=50&before=<ISO>&cameraId=<id>`
- `GET /api/events/{id}`
- `GET /api/events/{id}/snapshot` for the saved frame (`image/jpeg`)
- `GET /api/labels`
- `PUT /api/events/{id}/correction`
- `DELETE /api/events/{id}` removes one event (204, or 404 when it is already gone)
- `DELETE /api/events?confirm=all` removes every event and returns `{ "deleted": n }`. Without `confirm=all` the API responds 400. This client always sends that query.
- `GET /api/stats/daily?date=YYYY-MM-DD&tz=<IANA>`
- `GET /api/video/{cameraId}/{path}` for the HLS playlist and segments

Assumptions coded here, so the API can match them:

- Responses are JSON, camelCase. A non-2xx status is an error. `/health` with `status: "degraded"` is still HTTP 200.
- Event `id` is an opaque UUID string. The app does not parse it as a number. Route params, query params, and `/api/events/{id}` paths keep that string unchanged.
- `confidence` and `snapshotConfidence` are fractions from 0 to 1, or null.
- Events are newest `startedAt` first. `before` is exclusive.
- `hlsUrl` is relative to the API origin, and every playlist entry stays under `/api/video/`. The player rejects any other host.
- Daily `cats` is the full set to display. Names are not hard-coded in the app.
- The events list shows `activity` and `cat`. Event detail shows `predictedLabel` and `snapshotConfidence` for the saved frame.
- Event payloads include `predictedLabel`, `snapshotConfidence`, `hasSnapshot`, and `correction` (`{ label, status, updatedAt }` or null). `status` is `labeled`, `skip`, or `unclear`. A labeled correction has a label; skip and unclear have `label: null`. The same new fields may arrive in snake_case (`predicted_label`, `snapshot_confidence`, `has_snapshot`, `updated_at`); the client accepts either spelling. `snapshot_path` is never read.
- `GET /api/labels` returns `{ "labels": [ ... ] }` in model order. The picker renders that array. Skip and Unclear are statuses, not entries in that list.
- `PUT /api/events/{id}/correction` sends exactly `{ "label": "<one of labels>" }` or `{ "status": "skip" | "unclear" }` and returns the correction object.
- `GET /api/events/{id}/snapshot` is fetched with the same auth and credentials as JSON. The bytes become a blob URL. The image view does not request that URL on its own.
- Deleting one event treats HTTP 404 as already deleted. Delete all uses the integer `deleted` count from the response. The confirmation includes that loaded count only when the page is the full set.
- Camera `kind` may be `food`, `water`, or `room`. Any other value is shown as a generic camera. The list renders every camera the API returns.
- Activity `present` is shown as presence. Daily stats only show eating and drinking counts.

## Auth

Every JSON call, snapshot fetch, push subscription, and video request goes through `getAuthHeaders()` in `src/api/auth.ts`. A configured absolute origin uses `credentials: 'include'`. Same-origin web uses `credentials: 'same-origin'` for JSON, and the player loads a relative playlist so media cookies go to the page origin. Cookies still flow when Entra is on.

When `EXPO_PUBLIC_ENTRA_TENANT_ID`, `EXPO_PUBLIC_ENTRA_CLIENT_ID`, and `EXPO_PUBLIC_ENTRA_API_SCOPE` are all non-empty, the web app signs in with Microsoft Entra (authorization code and PKCE) through `@azure/msal-browser`. Those three names are read as literal `process.env.EXPO_PUBLIC_...` properties so Expo can inline them. The cache is `sessionStorage`, so it ends when the tab closes. The redirect URI is `window.location.origin`. Register that origin, and `http://localhost:8081` for local dev. API calls wait for that sign-in, then send `Authorization: Bearer`. A 401 with a cached account retries once after a forced refresh. A 401 with no account starts interactive sign-in. Native builds do not load MSAL. If all three values are empty, web keeps today's Cloudflare Access cookie behavior. If only some are set, the app shows which `EXPO_PUBLIC_ENTRA_*` names are missing and does not call the API.

The service worker only displays notifications. It does not call the API. Push subscription create and delete stay in the page, so they use the same bearer as other API calls.

Native sign-in uses Cloudflare Access Managed OAuth (authorization code and PKCE) through `expo-web-browser` and `expo-auth-session`. The opaque access token and refresh token are stored in `expo-secure-store`. The system browser does not share its cookie jar with the app, so the `CF_Authorization` cookie cannot be copied into `cf-access-token`. Managed OAuth tokens are opaque and are sent as `Authorization: Bearer`. `cf-access-token` is the header for the JWT returned by `cloudflared access login`, and it is the wrong header for this token. No service token is shipped in the bundle.

DevOps configures the Access application as follows:

- Self-hosted application on the API hostname. No bypass for `/api` or `/health`.
- Login method: Microsoft Entra ID.
- Managed OAuth enabled under Advanced settings.
- Allow the redirect URI `catstream://oauth` exactly. Custom schemes cannot use a wildcard.
- Short access-token lifetime (about 15 minutes) and a longer grant session (about 24 hours). The app refreshes in the background and signs the person in again when the grant ends.
- Do not add a Service Auth policy for this app. A service token is a shared secret and must not be embedded here.

The origin still receives `Cf-Access-Jwt-Assertion` after Access validates the bearer token. If Managed OAuth cannot be turned on, the later path is a public Entra client with PKCE and an API audience, with Access configured to accept that token. Until Access accepts it, the request never reaches the API.

Cloudflare Access normally proves a browser session with the `CF_Authorization` cookie (HttpOnly, default SameSite=None). A page that has already logged in through Access will send that cookie to the API host. Native apps do not have that cookie jar, and neither does a video player unless the header hook adds something.

What each player can actually send:

- Android and iOS use `expo-video`. `VideoSource.headers` is passed through, and this app sets it from `getAuthHeaders()`. Confirm on a device that both the playlist and the segment requests keep those headers. HLS stacks have dropped headers on follow-up requests before. Native Entra sign-in is not in this build.
- Chrome, Firefox, and Edge use `hls.js`. `xhrSetup` and `fetchSetup` call `applyAuthHeaders()`, which reads `getAuthHeaders()`, and send cookies (`withCredentials` / `credentials: 'include'`). Playlist and segment requests both get `Authorization` when an Entra token is cached. That path needs CORS on `/api/video/*`.
- Safari plays HLS natively. A media element cannot set `Authorization`. The player appends `access_token` to the playlist URL and sets `crossorigin="use-credentials"` so the Access cookie can still be sent. Segment requests stay authorized only when the API copies `access_token` onto the segment URIs it writes into the playlist. Without that, Safari can load the playlist and then fail the segments.
- Snapshots are fetched with the bearer token and shown from a blob URL. The screen revokes that URL when the image is replaced or the screen closes. An `<img>` request is not used, because it cannot set `Authorization`.

Recommended next step, still without putting a secret in this repo: sign the person in with Microsoft Entra through Cloudflare Access (later, `expo-auth-session`) and keep the short-lived Access token in memory. `getAuthHeaders()` should then return `cf-access-token: <token>` for both `fetch` and the video players. Access already accepts that header from non-browser clients. The token expires with the Access session and is tied to a user.

A Cloudflare Access service token (`CF-Access-Client-Id` and `CF-Access-Client-Secret`) also gets a request through the tunnel, and it can be attached in the same header hook, including video. Do not ship it in this app. Those values are a long-lived shared secret. `EXPO_PUBLIC_*` values and anything else in the bundle can be extracted from a store build or a web export. A leaked service token can call the tunnel until it is revoked, and it is not a person's identity. It is only reasonable on a private device image where the secret is injected from outside the bundle. This project does not do that.

Validating an Entra bearer token inside catstream-api is the right user check at the origin, but it does not by itself pass Cloudflare Access. Access still has to accept the request (cookie, `cf-access-token`, or a service token) before the C# process sees it.

For the web build, the API also needs CORS on the JSON routes and on the HLS proxy: allow the web origin, allow credentials, and allow the headers `cf-access-token`, `authorization`, `CF-Access-Client-Id`, and `CF-Access-Client-Secret`.

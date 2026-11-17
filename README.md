# Catstream

Small pet-feeder camera monitor for iOS, Android, and web. It talks to the separate `catstream-api` service. Video URLs always come from that API's HLS proxy. Sign-in is Microsoft Entra on web.

The app uses Expo SDK 58 and TypeScript. A phone's Expo Go app can lag the current SDK during a release; this project targets SDK 58. Web, a simulator, or a development build use this repo directly.

## Architecture

Routes stay thin. A screen loads data through a hook and renders presentational components.

| Folder | What lives there |
| --- | --- |
| `src/app` | Expo Router. Each file reads params and renders one feature screen. |
| `src/features` | Cameras, events, today, and settings. Hooks own loading and actions. Components own layout. |
| `src/components` | Shared UI: screen chrome, loading and error, dialogs, refresh control, and the video player. |
| `src/hooks` | `useApi` and `useResource`, shared by the feature hooks. |
| `src/api` | The typed `Api` client, JSON readers, fixtures, URL rules, and path builders. |
| `src/auth` | Microsoft Entra on web. The native module is a no-op so the bundle does not load MSAL. |
| `src/config` | Public env reads for the API base URL and Entra. Names stay literal `process.env.EXPO_PUBLIC_*` properties so Expo can inline them. |
| `src/notifications` | Device push and web push. The service worker only displays notifications. |
| `src/theme.ts` | Colors and spacing. |

A feature hook calls `useApi()`, which is the shared client unless a test passes one in. `createHttpApi` attaches the Entra bearer token, retries a 401 once, and parses each route through the readers in `src/api`. Screens do not call `fetch` themselves.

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

On web, empty means the app is served by catstream-api on the same origin. JSON calls use relative paths (`/health`, `/api/...`). HLS playlists stay relative (`/api/video/...`) and resolve against `window.location.origin`. The player accepts that origin and rejects any other host. Authorization is the Entra bearer token, or `access_token` on the playlist URL when the player cannot set headers.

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

The web build uses Web Push (VAPID) beside that native path. Settings shows Enable notifications only when `serviceWorker` is on `navigator` and `PushManager` is on `window`. The tap calls `Notification.requestPermission()` before any other await, then registers `/sw.js` at scope `/`, reads `GET /api/push/web/vapid-public-key`, subscribes, and `POST`s `PushSubscription.toJSON()` to `/api/push/web/subscriptions`. Disable unsubscribes in the browser and `DELETE`s `{ endpoint }` on that same path. JSON calls use the existing client and send the Entra bearer token. On iPhone and iPad, outside standalone display, Settings tells the person to Add to Home Screen first. Web push on iOS 16.4+ works from that Home Screen app.

`public/sw.js` shows the push payload and, on click, focuses an open window and navigates it to `data.url` (or `/events`). With no open window it calls `openWindow`. Paths that are not same-origin app paths open `/events`. The worker has no fetch handler, so `/api` is not cached.

Serve `/sw.js` as JavaScript and `/manifest.webmanifest` as a manifest or JSON document.

- `GET /manifest.webmanifest` (the document link uses `crossorigin="use-credentials"`)
- `GET /sw.js`
- `GET /icon-192.png`, `GET /icon-512.png`, `GET /apple-touch-icon.png` (the Apple icon link also uses `crossorigin="use-credentials"`)
- `GET /api/push/web/vapid-public-key`
- `POST /api/push/web/subscriptions`
- `DELETE /api/push/web/subscriptions`

To test native push: install a development build on a device, sign in, enable notifications, and have the API send an Expo push whose data is `{ "eventId": "11111111-2222-4333-8444-555555555555", "cameraId": "cam1" }`.

To test web push on an iPhone (iOS 16.4 or later, HTTPS): open the site in Safari and sign in. Settings shows the Home Screen hint. Use Share, then Add to Home Screen, and open the app from the Home Screen. In Settings, tap Enable notifications and allow the prompt. A web push whose `url` is `/events` should focus that page. Disable notifications removes the browser subscription and deletes it on the API. Firefox on Android can enable notifications from the browser tab; it does not need the Home Screen step.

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

Microsoft Entra is the only sign-in. Every JSON call, snapshot fetch, push subscription, and video request goes through `getAuthHeaders()` in `src/api/auth.ts` and sends `Authorization: Bearer` when a token is cached. Same-origin web uses relative URLs with `credentials: 'same-origin'`. An absolute API origin uses `credentials: 'omit'`.

When `EXPO_PUBLIC_ENTRA_TENANT_ID`, `EXPO_PUBLIC_ENTRA_CLIENT_ID`, and `EXPO_PUBLIC_ENTRA_API_SCOPE` are all non-empty, the web app signs in with Microsoft Entra (authorization code and PKCE) through `@azure/msal-browser`. Those three names are read as literal `process.env.EXPO_PUBLIC_...` properties so Expo can inline them. The cache is `sessionStorage`, so it ends when the tab closes. The redirect URI is `window.location.origin`. Register that origin, and `http://localhost:8081` for local dev. API calls wait for that sign-in, then send `Authorization: Bearer`. A 401 with a cached account retries once after a forced refresh. A 401 with no account starts interactive sign-in. Native builds do not load MSAL yet. If all three values are empty, the web app does not show the sign-in gate. If only some are set, the app shows which `EXPO_PUBLIC_ENTRA_*` names are missing and does not call the API.

The service worker only displays notifications. It does not call the API. Push subscription create and delete stay in the page, so they use the same bearer as other API calls.

What each player can actually send:

- Android and iOS use `expo-video`. `VideoSource.headers` is passed through, and this app sets it from `getAuthHeaders()`. Confirm on a device that both the playlist and the segment requests keep those headers. HLS stacks have dropped headers on follow-up requests before. Native Entra sign-in is not in this build.
- Chrome, Firefox, and Edge use `hls.js`. `xhrSetup` and `fetchSetup` call `applyAuthHeaders()`, which reads `getAuthHeaders()`. Playlist and segment requests both get `Authorization` when an Entra token is cached. That path needs CORS on `/api/video/*` that allows the `authorization` header.
- Safari plays HLS natively. A media element cannot set `Authorization`. The player appends `access_token` to the playlist URL. Segment requests stay authorized only when the API copies `access_token` onto the segment URIs it writes into the playlist. Without that, Safari can load the playlist and then fail the segments.
- Snapshots are fetched with the bearer token and shown from a blob URL. The screen revokes that URL when the image is replaced or the screen closes. An image element request is not used, because it cannot set `Authorization`.

Do not ship a service token in this app. `EXPO_PUBLIC_*` values and anything else in the bundle can be extracted from a store build or a web export.
